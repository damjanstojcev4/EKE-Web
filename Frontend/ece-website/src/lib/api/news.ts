import type { NewsRecord } from "../news-publication";
import type { ArticleContentBlock, ArticleText } from "@/types/news";
import manifest from "@/content/route-manifest.json";
export type PublicNews = NewsRecord & {
  slug: string;
  emphasis: string | null;
  introduction: string | null;
  contentJson: string | null;
  heroUrl: string | null;
  heroAlt: string | null;
  relatedIds: string | null;
};
export function articleBlocks(value: string | null): ArticleContentBlock[] {
  try {
    const blocks = JSON.parse(value || "[]");
    if (!Array.isArray(blocks)) return [];
    return blocks.filter((block) => {
      if (block?.type === "heading" || block?.type === "markdown")
        return typeof block.text === "string" && block.text.trim();
      if (block?.type === "paragraph")
        return (
          Array.isArray(block.text) &&
          block.text.length &&
          block.text.every((run: ArticleText) => typeof run?.text === "string")
        );
      if (block?.type === "list")
        return (
          Array.isArray(block.items) &&
          block.items.length &&
          block.items.every(
            (item: { title: string; text: string }) =>
              typeof item?.title === "string" && typeof item.text === "string",
          )
        );
      return false;
    });
  } catch {
    return [];
  }
}
export function validSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
// Keep the shared query route distinct even when an editor publishes "read".
export const newsReader = manifest.news.includes("read")
  ? "read--article"
  : "read";
export function newsHref(slug: string) {
  if (!validSlug(slug)) return undefined;
  return manifest.news.includes(slug)
    ? `/news/${encodeURIComponent(slug)}/`
    : `/news/${newsReader}/?slug=${slug}`;
}
export function categoryLabel(category: string | null) {
  return category === "OPEN_CALL" ? "Open call" : "Latest news";
}
export function displayDate(value: string | null) {
  return value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Skopje",
      })
    : "";
}
