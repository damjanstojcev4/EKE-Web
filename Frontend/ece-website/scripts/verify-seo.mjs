import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { seoPages, titleWithSite } from "../src/lib/seo.ts";
import projects from "../src/content/project-seo.json" with { type: "json" };
import newsArticles from "../src/content/news-seo.json" with { type: "json" };
import { summarize } from "../src/lib/seo.ts";

const root = path.resolve("out");
const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
const attrs = (tag) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((match) => [
      match[1],
      decode(match[2]),
    ]),
  );
const documents = {
  "/": ["partner-information-2027"],
  "/contact/": ["partner-information-2027"],
  "/about/": ["statute-mk-en", "annual-report-2025-en", "financial-report-2025-en"],
};
const errors = [];
const publicRoutes = new Set(
  Object.values(seoPages).map((page) => `${page.path.replace(/\/$/, "")}/`),
);
const indexableRoutes = new Set();
let count = 0;
let production;
let base;

async function check(file) {
  const html = await readFile(file, "utf8");
  const route = `/${path
    .relative(root, file)
    .replaceAll(path.sep, "/")
    .replace(/index\.html$/, "")}`;
  if (route === "/404.html" || route === "/404/" || route === "/_not-found/")
    return;
  count++;
  for (const name of documents[route] ?? []) {
    const href = `/documents/eke-bitola-${name}.pdf`;
    const links = [...html.matchAll(/<a\s[^>]*>/g)].map((match) => attrs(match[0]));
    const link = links.find((tag) => tag.href === href);
    assert.equal(link?.target, "_blank", `${route}: ${href}`);
    assert.equal(link.rel, "noopener noreferrer");
    assert.equal((await readFile(path.join(root, href))).subarray(0, 5).toString(), "%PDF-");
  }
  if (route === "/about/") assert.match(html, /aria-disabled="true" aria-label="Policies — download unavailable"/);
  const titleMatches = [...html.matchAll(/<title>([^<]*)<\/title>/g)];
  assert.equal(titleMatches.length, 1, `${route}: exactly one title`);
  const title = decode(titleMatches[0][1]);
  assert.equal(title, titleWithSite(title), `${route}: title suffix`);
  const tags = [...html.matchAll(/<meta\s[^>]*>/g)].map((match) =>
    attrs(match[0]),
  );
  const meta = (name) => {
    const matches = tags.filter(
      (tag) => tag.name === name || tag.property === name,
    );
    assert.equal(matches.length, 1, `${route}: exactly one ${name}`);
    return matches[0].content;
  };
  const description = meta("description");
  assert.ok(description, `${route}: description`);
  assert.equal(meta("og:title"), title);
  assert.equal(meta("twitter:title"), title);
  assert.equal(meta("og:description"), description);
  assert.equal(meta("twitter:description"), description);
  assert.equal(meta("og:site_name"), "EKE");
  assert.equal(meta("og:locale"), "en_US");
  assert.equal(meta("twitter:card"), "summary_large_image");
  const robots = meta("robots");
  const indexable = !robots.includes("noindex");
  if (route === "/") production = indexable;
  if (production === false)
    assert.equal(indexable, false, `${route}: staging cannot index`);
  if (route === "/homepage-preview/") assert.equal(indexable, false);
  if (indexable) indexableRoutes.add(route);
  const canonicals = [...html.matchAll(/<link\s[^>]*>/g)]
    .map((match) => attrs(match[0]))
    .filter((tag) => tag.rel === "canonical");
  if (indexable || base)
    assert.equal(canonicals.length, 1, `${route}: canonical count`);
  assert.ok(canonicals.length <= 1, `${route}: no duplicate canonical`);
  if (canonicals.length) {
    const canonical = new URL(canonicals[0].href);
    base ??= canonical.origin;
    assert.equal(canonical.origin, base);
    assert.equal(canonical.protocol, "https:");
    assert.ok(!/staging|preview|localhost/.test(canonical.hostname));
    assert.equal(
      canonical.pathname,
      route === "/homepage-preview/" ? "/" : route,
    );
    assert.equal(meta("og:url"), canonical.href);
  } else {
    assert.equal(
      indexable,
      false,
      `${route}: unconfigured builds cannot index`,
    );
    assert.equal(tags.filter((tag) => tag.property === "og:url").length, 0);
  }
  const staticPage = Object.values(seoPages).find(
    (page) => `${page.path.replace(/\/$/, "")}/` === route,
  );
  if (staticPage) {
    assert.equal(title, `${staticPage.title} | EKE`);
    assert.equal(description, staticPage.description);
  }
  const project = projects.find((item) => `/projects/${item.slug}/` === route);
  const article = newsArticles.find((item) => `/news/${item.slug}/` === route);
  if (project) {
    assert.equal(title, titleWithSite(project.title));
    assert.equal(
      description,
      summarize(project.summary) || project.title,
    );
  }
  if (article) {
    assert.equal(title, titleWithSite(article.title));
    assert.equal(description, summarize(article.summary) || article.title);
    if (article.modifiedAt) assert.equal(meta("article:modified_time"), article.modifiedAt);
    const published = tags.filter(
      (tag) => tag.property === "article:published_time",
    );
    if (article.publishedAt) {
      assert.equal(published.length, 1);
      assert.equal(published[0].content, article.publishedAt);
    }
  }
  if (base) {
    assert.equal(meta("twitter:image"), meta("og:image"));
    assert.equal(attrs(html.match(/<link rel="icon"[^>]*>/)[0]).href, "/assets/eke-favicon.png");
    if (staticPage) assert.equal(meta("og:image"), new URL(staticPage.image, process.env.SEO_ASSET_ORIGIN || base).href);
  }
  for (const image of tags.filter(
    (tag) => tag.property === "og:image" || tag.name === "twitter:image",
  )) {
    const url = new URL(image.content);
    assert.equal(url.origin, new URL(process.env.SEO_ASSET_ORIGIN || base).origin);
    if (project?.image && decodeURIComponent(url.pathname) === decodeURIComponent(project.image)) continue;
    if (article && /^\/api\/uploads\/news\/[^/]+$/.test(url.pathname)) {
      assert.ok(
        [article.heroUrl, article.imageUrl].some(
          (path) =>
            path &&
            decodeURIComponent(path) === decodeURIComponent(url.pathname),
        ),
      );
      continue;
    }
    const imageFile = path.join(root, decodeURIComponent(url.pathname));
    assert.ok((await stat(imageFile)).size > 0, `${route}: image exists`);
  }
  const schemas = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].map((match) => JSON.parse(match[1]));
  const nodes = schemas.flatMap((schema) => schema["@graph"] ?? [schema]);
  assert.equal(
    nodes.filter((node) => node["@type"] === "Organization").length,
    base ? 1 : 0,
  );
  assert.equal(
    nodes.filter((node) => node["@type"] === "WebSite").length,
    base ? 1 : 0,
  );
  if (staticPage && route !== "/" && base)
    assert.equal(
      nodes.filter((node) => node["@type"] === "BreadcrumbList").length,
      1,
    );
  const dynamicRoute = /^\/(news|projects)\/.+\/$/.test(route);
  if (
    dynamicRoute &&
    (project || article) && base
  ) {
    publicRoutes.add(route);
    assert.equal(
      nodes.filter((node) => node["@type"] === "BreadcrumbList").length,
      1,
    );
    assert.ok(description.length <= 160);
    assert.equal(
      meta("og:type"),
      route.startsWith("/news/") ? "article" : "website",
    );
  } else if (dynamicRoute) {
    assert.equal(indexable, false, `${route}: unfinished details excluded`);
  }
}

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "_next") continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (entry.name.endsWith(".html")) {
      try {
        await check(file);
      } catch (error) {
        errors.push(`${file}: ${error.message}`);
      }
    }
  }
}

// Establish the build's indexing mode before walking other pages.
await check(path.join(root, "index.html"));
if (process.env.SEO_ENVIRONMENT === "production") {
  assert.equal(production, true, "production homepage must be indexable");
  assert.equal(base, new URL(process.env.PRODUCTION_SITE_URL).origin);
}
count = 0;
await walk(root);
const robots = await readFile(path.join(root, "robots.txt"), "utf8");
const sitemap = await readFile(path.join(root, "sitemap.xml"), "utf8");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => new URL(decode(match[1])),
);
assert.equal(
  locations.length,
  new Set(locations.map((url) => url.href)).size,
  "no duplicate sitemap entries",
);
assert.equal(
  locations.length,
  production ? publicRoutes.size : 0,
  "sitemap contains only complete public routes",
);
if (production) {
  assert.deepEqual(indexableRoutes, publicRoutes);
  assert.ok(robots.includes(`Sitemap: ${base}/sitemap.xml`));
  assert.ok(robots.includes("Disallow: /admin"));
  assert.deepEqual(new Set(locations.map((url) => url.pathname)), publicRoutes);
} else assert.ok(robots.includes("Disallow: /"));
for (const url of locations) {
  assert.equal(url.origin, base);
  assert.ok((await stat(path.join(root, url.pathname, "index.html"))).isFile());
}
assert.deepEqual(errors, []);
console.log(
  `Verified metadata, canonicals, social images, JSON-LD, robots and sitemap across ${count} exported pages (${production ? "production" : "staging"}).`,
);
