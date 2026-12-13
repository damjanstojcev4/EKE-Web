import { Suspense } from "react";
import { createMetadata, seoPages, summarize } from "@/lib/seo";
import { exportedArticles, newsImage } from "@/lib/news-seo";
import { newsReader } from "@/lib/api/news";
import { NewsStructuredData } from "@/components/SeoStructuredData";
import manifest from "@/content/route-manifest.json";
import PublicArticle from "@/components/news/PublicArticle";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = exportedArticles.find((item) => item.slug === slug);
  const path = `/news/${slug}`;
  if (!article)
    return createMetadata({ ...seoPages.news, path, noindex: true });
  const metadata = createMetadata({
    path,
    title: article.title,
    description: summarize(article.summary),
    article: { publishedTime: article.publishedAt },
  });
  const image = newsImage(article);
  if (image && metadata.openGraph && metadata.twitter) {
    metadata.openGraph.images = [{ url: image, alt: article.title }];
    metadata.twitter.images = [image];
  }
  return metadata;
}
export const dynamicParams = false;
export function generateStaticParams() {
  return [...manifest.news, newsReader].map((slug) => ({ slug }));
}
export default async function NewsDetails({ params }: Props) {
  const { slug } = await params;
  const article = exportedArticles.find((item) => item.slug === slug);
  return (
    <>
      {article && <NewsStructuredData article={article} />}
      <Suspense
        fallback={
          <p className="min-h-screen px-[6vw] pt-48" role="status">
            Loading article…
          </p>
        }
      >
        <PublicArticle slug={slug} />
      </Suspense>
    </>
  );
}
