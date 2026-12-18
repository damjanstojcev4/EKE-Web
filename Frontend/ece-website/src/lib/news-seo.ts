import snapshot from "@/content/news-seo.json";
import manifest from "@/content/route-manifest.json";
import { mediaUrl } from "./api/client";
import { seoAssetOrigin, seoPages, socialImage } from "./seo";

export type NewsSeo = {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  modifiedAt?: string;
  heroUrl?: string | null;
  imageUrl?: string | null;
};
export const exportedArticles: NewsSeo[] = (snapshot as NewsSeo[]).filter(
  (item) => manifest.news.includes(item.slug),
);

export function newsImage(article: NewsSeo) {
  const base = seoAssetOrigin();
  const image = mediaUrl(article.heroUrl) || mediaUrl(article.imageUrl);
  return base && image ? new URL(image, base).href : socialImage(seoPages.news.image);
}
