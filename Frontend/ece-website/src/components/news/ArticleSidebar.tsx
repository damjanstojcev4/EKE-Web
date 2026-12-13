"use client";

import Link from "next/link";
import { Arrow } from "@/components/ui";
import { newsHref, type PublicNews } from "@/lib/api/news";
import { mediaUrl } from "@/lib/api/client";
import {
  sidebar,
  sidebarCard,
  cardImage,
  cardPicture,
  sidebarSummary,
} from "./article-styles";

export default function ArticleSidebar({
  articles,
}: {
  articles: PublicNews[];
}) {
  return (
    <aside className={sidebar} aria-label="More news" data-text-reveal="off">
      <div
        id="sidebar-news"
        className="overflow-hidden [&>article:last-child]:mb-0 [&>article:last-child]:pb-0 [&>article:last-child]:after:hidden"
      >
        {articles.map((article) => (
          <article className={sidebarCard} key={article.id}>
            {mediaUrl(article.imageUrl) && (
              <Link
                href={newsHref(article.slug)!}
                prefetch={false}
                className={cardImage}
                aria-label={article.title || "Read article"}
              >
                <img
                  className={cardPicture}
                  src={mediaUrl(article.imageUrl)}
                  alt={article.imageAlt || ""}
                  width={427}
                  height={188}
                />
                <span className="grid place-items-center absolute bottom-[calc(12*var(--u))] right-[calc(12*var(--u))] w-[calc(40*var(--u))] h-[calc(30*var(--u))] bg-surface rounded-[calc(3*var(--u))] [@media(max-width:768px)]:w-[44px] [@media(max-width:768px)]:h-[36px] [@media(max-width:768px)]:bottom-[12px] [@media(max-width:768px)]:right-[12px]">
                  <Arrow file="vector12.svg" />
                </span>
              </Link>
            )}
            <h2 className="text-[length:calc(30*var(--u)-2px)] leading-[calc(38*var(--u))] font-bold mt-[calc(30*var(--u))]! [@media(min-width:769px)_and_(max-width:1100px)]:text-[19px] [@media(min-width:769px)_and_(max-width:1100px)]:leading-[1.2] [@media(max-width:768px)]:text-[24px] [@media(max-width:768px)]:leading-[1.2] [@media(max-width:768px)]:mt-[22px]!">
              <Link href={newsHref(article.slug)!} prefetch={false}>
                {article.title}
              </Link>
            </h2>
            <p className={`${sidebarSummary} line-clamp-3`}>
              {article.shortDescription}
            </p>
          </article>
        ))}
      </div>
    </aside>
  );
}
