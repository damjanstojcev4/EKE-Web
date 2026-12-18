import type { MetadataRoute } from "next";
import { exportedArticles } from "@/lib/news-seo";
import { canonicalUrl, getSiteConfig, seoPages } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!getSiteConfig().indexable) return [];
  return [
    ...Object.values(seoPages).map((page) => ({
      url: canonicalUrl(page.path)!,
    })),
    ...exportedArticles.map((article) => ({
      url: canonicalUrl(`/news/${article.slug}`)!,
      // Publication date is reliable; no modification timestamp is supplied.
      ...(article.publishedAt ? { lastModified: article.publishedAt } : {}),
    })),
  ];
}
