import { writeFile } from "node:fs/promises";
// Explicit operator action, never part of build. Only public endpoints, no credentials.
const base = process.env.ROUTE_MANIFEST_API;
if (!base || !/^https?:\/\//.test(base))
  throw new Error(
    "Set ROUTE_MANIFEST_API to the intended API origin (including /api)",
  );
async function get(path) {
  const r = await fetch(`${base.replace(/\/$/, "")}${path}`, { signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
}
const news = [];
for (let page = 0; ; page++) {
  const result = await get(`/news/public?page=${page}&size=100`);
  news.push(...result.content);
  if (page + 1 >= result.totalPages) break;
}
const projects = await get("/projects/public");
const clean = (values) =>
  [...new Set(["unavailable", ...values])]
    .filter(
      (s) => typeof s === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s),
    )
    .sort();
const date = (value) => Number.isFinite(Date.parse(value)) ? value : undefined;
const projectSlugs = clean(projects.map((project) => project.slug)).filter((slug) => slug !== "details");
const projectMetadata = projects
  .filter((project) => project.slug !== "unavailable" && projectSlugs.includes(project.slug) && project.title?.trim())
  .map(({ slug, title, quickSummary, description, background, objectives, image, imageAlt, updatedAt }) => ({
    slug, title, summary: quickSummary || description || background || objectives || title,
    image, imageAlt, modifiedAt: date(updatedAt),
  }));
const slugs = clean(news.map((n) => n.slug));
const articles = news
  .filter(
    (n) =>
      slugs.includes(n.slug) &&
      n.title &&
      n.published &&
      Date.parse(n.publishedAt) <= Date.now(),
  )
  .map((n) => ({
    slug: n.slug,
    title: n.title,
    summary: n.shortDescription || n.introduction || n.title,
    publishedAt: n.publishedAt,
    modifiedAt: date(n.updatedAt),
    heroUrl: n.heroUrl,
    imageUrl: n.imageUrl,
  }));
await writeFile(
  new URL("../src/content/news-seo.json", import.meta.url),
  JSON.stringify(articles, null, 2) + "\n",
);
await writeFile(
  new URL("../src/content/project-seo.json", import.meta.url),
  JSON.stringify(projectMetadata, null, 2) + "\n",
);
await writeFile(
  new URL("../src/content/route-manifest.json", import.meta.url),
  JSON.stringify({ news: slugs, projects: projectSlugs }, null, 2) + "\n",
);
console.log(
  `Prepared ${projectMetadata.length} published projects and ${articles.length} published news articles for the static export.`,
);
