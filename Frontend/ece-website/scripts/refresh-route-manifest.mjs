import { writeFile } from "node:fs/promises";
// Explicit operator action, never part of build. Only public endpoints, no credentials.
const base = process.env.ROUTE_MANIFEST_API;
if (!base || !/^https?:\/\//.test(base))
  throw new Error(
    "Set ROUTE_MANIFEST_API to the intended API origin (including /api)",
  );
async function get(path) {
  const r = await fetch(`${base.replace(/\/$/, "")}${path}`);
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
}
const news = [];
for (let page = 0; ; page++) {
  const result = await get(`/news/public?page=${page}&size=100`);
  news.push(...result.content);
  if (page + 1 >= result.totalPages) break;
}
const projects = (await get("/projects/public")).map((p) => p.slug);
const clean = (values) =>
  [...new Set(["unavailable", ...values])]
    .filter(
      (s) => typeof s === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s),
    )
    .sort();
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
    heroUrl: n.heroUrl,
    imageUrl: n.imageUrl,
  }));
await writeFile(
  new URL("../src/content/news-seo.json", import.meta.url),
  JSON.stringify(articles, null, 2) + "\n",
);
await writeFile(
  new URL("../src/content/route-manifest.json", import.meta.url),
  JSON.stringify({ news: slugs, projects: clean(projects) }, null, 2) + "\n",
);
console.log(
  "Route manifest refreshed. Review, commit and rebuild to make new detail URLs available.",
);
