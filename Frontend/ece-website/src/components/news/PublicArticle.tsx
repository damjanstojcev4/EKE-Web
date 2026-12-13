"use client";
import { useEffect } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ArticleContent from "./ArticleContent";
import ArticleShare from "./ArticleShare";
import { useApi } from "@/lib/api/use-api";
import { externalUrl, mediaUrl } from "@/lib/api/client";
import {
  validSlug,
  newsReader,
  newsHref,
  articleBlocks,
  categoryLabel,
  displayDate,
  type PublicNews,
} from "@/lib/api/news";
import styles from "./article.module.css";
import MoreNews from "./MoreNews";
import { useSearchParams } from "next/navigation";

function Unavailable({ message }: { message: string }) {
  return (
    <div className="min-h-[65vh] px-[6vw] pt-48">
      <h1 className="text-4xl font-bold">Article unavailable</h1>
      <p role="alert" className="my-6">
        {message}
      </p>
      <Link className="underline" href="/news/">
        Back to News
      </Link>
    </div>
  );
}

export default function PublicArticle({ slug }: { slug: string }) {
  const query = useSearchParams();
  const current = slug === newsReader ? (query?.get("slug") ?? "") : slug;
  return (
    <div className={`${styles.page} bg-surface-muted overflow-clip`}>
      <Header />
      <main id="main">
        {validSlug(current) ? (
          <Article key={current} slug={current} />
        ) : (
          <Unavailable message="Invalid article address." />
        )}
      </main>
      <Footer />
    </div>
  );
}

function Article({ slug }: { slug: string }) {
  const { data: article, error } = useApi<PublicNews>("/news/slug/" + slug);
  useEffect(() => {
    if (
      !article?.title ||
      !article.slug ||
      !newsHref(article.slug)?.includes("?")
    )
      return;
    const previous = document.title;
    document.title = article.title + " | EKE";
    return () => {
      document.title = previous;
    };
  }, [article]);
  if (error || (article && (article.slug !== slug || !article.title)))
    return (
      <Unavailable message={error || "This article is no longer available."} />
    );
  if (!article)
    return (
      <p className="min-h-screen px-[6vw] pt-48" role="status">
        Loading article…
      </p>
    );
  const hero = mediaUrl(article.heroUrl) || mediaUrl(article.imageUrl);
  const blocks = articleBlocks(article.contentJson);
  const intro = article.introduction?.trim() || article.shortDescription;
  const emphasis = article.emphasis?.trim();
  const highlight = emphasis && intro?.endsWith(emphasis);
  const date = displayDate(article.publishedAt);
  return (
    <div className="wrap-anywhere">
      {hero && (
        <div className="pt-[calc(77*var(--u))] [@media(max-width:768px)]:pt-[95px]">
          <img
            className="w-full h-[calc(777*var(--u))] object-cover [@media(max-width:768px)]:h-[clamp(220px,45vw,350px)]"
            src={hero}
            alt={article.heroAlt || article.imageAlt || ""}
          />
        </div>
      )}
      <div
        className={`relative grid grid-cols-[calc(1195*var(--u))_calc(428*var(--u))] gap-x-[calc(85*var(--u))] ${hero ? "mt-[calc(-202*var(--u))] [@media(max-width:768px)]:mt-[-38px]" : "pt-40 [&>aside]:pt-0"} mr-[calc(80*var(--u))] mb-0 ml-[calc(132*var(--u))] [align-items:start] [@media(max-width:768px)]:flex [@media(max-width:768px)]:flex-col [@media(max-width:768px)]:gap-[45px] [@media(max-width:768px)]:mx-[24px]`}
      >
        <article className="[@media(max-width:768px)]:w-full">
          <header className="pt-[calc(44*var(--u))] px-[calc(46*var(--u))] pb-[calc(26*var(--u))] border border-solid border-[#ffffff60] rounded-t-[calc(25*var(--u))] [background:linear-gradient(#fafafa40,#fafafa_90%)] backdrop-blur-[calc(40*var(--u))] [@media(max-width:768px)]:py-[25px] [@media(max-width:768px)]:px-[20px] [@media(max-width:768px)]:rounded-t-[18px] [@media(max-width:768px)]:backdrop-blur-[20px]">
            <div className="flex flex-wrap items-start gap-[calc(68*var(--u))] [@media(max-width:768px)]:flex-wrap [@media(max-width:768px)]:gap-x-[24px] [@media(max-width:768px)]:gap-y-[16px]">
              <div className="flex gap-[calc(6*var(--u))] text-[length:calc(16*var(--u))] leading-[calc(20*var(--u))] ml-[calc(8*var(--u))] [@media(min-width:769px)_and_(max-width:1100px)]:text-[12px] [@media(min-width:769px)_and_(max-width:1100px)]:leading-[1.3] [@media(max-width:768px)]:text-[14px] [@media(max-width:768px)]:leading-[19px] [@media(max-width:768px)]:gap-[7px] [@media(max-width:768px)]:ml-0">
                <span className="w-[calc(18*var(--u))] h-[calc(18*var(--u))] bg-brand-blue [@media(max-width:768px)]:w-[16px] [@media(max-width:768px)]:h-[16px]" />
                <div>
                  {article.category && (
                    <strong>{categoryLabel(article.category)}</strong>
                  )}
                  {date && (
                    <time
                      className="block"
                      dateTime={article.publishedAt || undefined}
                    >
                      {date}
                    </time>
                  )}
                </div>
              </div>
              <ArticleShare title={article.title || ""} image={hero || ""} />
            </div>
            <h1 className="text-[length:calc(100*var(--u))] leading-none font-bold mt-[calc(36*var(--u))]! max-w-[calc(970*var(--u))] [@media(max-width:768px)]:text-[length:calc(clamp(34px,6.5vw,54px)-2px)] [@media(max-width:768px)]:leading-[1.05] [@media(max-width:768px)]:mt-[24px]! [@media(max-width:768px)]:max-w-none">
              {article.title}
            </h1>
          </header>
          {intro && (
            <p className="text-[length:calc(calc(28*var(--u))_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(36*var(--u))] mt-[calc(50*var(--u))]! mr-[calc(222*var(--u))]! ml-[calc(54*var(--u))]! [@media(min-width:769px)_and_(max-width:1100px)]:text-[length:calc(20px_-_var(--mobile-paragraph-reduction,0px))] [@media(min-width:769px)_and_(max-width:1100px)]:leading-[1.4] [@media(min-width:769px)_and_(max-width:1100px)]:mr-[45px]! [@media(max-width:768px)]:mt-[22px]! [@media(max-width:768px)]:mx-0! [@media(max-width:768px)]:text-[length:calc(21px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:768px)]:leading-[1.4]">
              {highlight ? intro.slice(0, -emphasis.length) : intro}
              {emphasis && (highlight || !article.introduction) && (
                <>
                  {" "}
                  <strong>{emphasis}</strong>
                </>
              )}
            </p>
          )}
          <div
            className={`${styles.body} mt-[calc(58*var(--u))] mr-[calc(222*var(--u))] ml-[calc(54*var(--u))] pt-[calc(66*var(--u))] border-t border-solid border-t-[#ddd] text-[length:max(16px,calc(20*var(--u)))] leading-[max(24px,calc(28*var(--u)))] [@media(min-width:769px)_and_(max-width:1100px)]:text-[16px] [@media(min-width:769px)_and_(max-width:1100px)]:leading-[1.5] [@media(min-width:769px)_and_(max-width:1100px)]:mr-[45px] [@media(max-width:768px)]:mt-[30px] [@media(max-width:768px)]:mx-0 [@media(max-width:768px)]:pt-[30px] [@media(max-width:768px)]:text-[17px] [@media(max-width:768px)]:leading-[1.55]`}
          >
            <ArticleContent blocks={blocks} />
            {externalUrl(article.mediaUrl) && (
              <p>
                <a href={externalUrl(article.mediaUrl)}>
                  {article.mediaKind === "AUDIO"
                    ? "Listen to audio"
                    : "Watch video"}
                </a>
              </p>
            )}
          </div>
        </article>
        <MoreNews article={article} />
      </div>
      <div
        aria-hidden="true"
        className="mx-[calc(80*var(--u))] mt-9 h-[calc(25*var(--u))] bg-brand-blue max-md:mx-6 max-md:h-3"
      />
    </div>
  );
}
