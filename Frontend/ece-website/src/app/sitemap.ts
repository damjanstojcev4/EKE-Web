import type { MetadataRoute } from "next";
import { exportedProjects } from "@/lib/project-seo";
import { exportedArticles } from "@/lib/news-seo";
import { canonicalUrl, getSiteConfig, seoPages } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!getSiteConfig().indexable) return [];
  return [
    ...Object.values(seoPages).map((page) => ({
      url: canonicalUrl(page.path)!,
    })),
    ...exportedProjects.map((project) => ({
      url: canonicalUrl(`/projects/${project.slug}`)!,
      lastModified: project.modifiedAt,
    })),
    ...exportedArticles.map((article) => ({
      url: canonicalUrl(`/news/${article.slug}`)!,
      lastModified: article.modifiedAt ?? article.publishedAt,
    })),
  ];
}
