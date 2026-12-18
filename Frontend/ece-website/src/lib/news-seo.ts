import snapshot from "@/content/news-seo.json";
import manifest from "@/content/route-manifest.json";
import { mediaUrl } from "./api/client";
import { getSiteConfig } from "./seo";

export type NewsSeo = {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  heroUrl?: string | null;
  imageUrl?: string | null;
};
export const exportedArticles: NewsSeo[] = (snapshot as NewsSeo[]).filter(
  (item) => manifest.news.includes(item.slug),
);

export function newsImage(article: NewsSeo) {
  const { base } = getSiteConfig();
  const image = mediaUrl(article.heroUrl) || mediaUrl(article.imageUrl);
  return base && image ? new URL(image, base).href : undefined;
}
