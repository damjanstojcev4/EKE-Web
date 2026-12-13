import Link from "next/link";
import { Arrow } from "@/components/ui";
import { usePublicNews } from "./usePublicNews";
import { newsHref, type PublicNews } from "@/lib/api/news";
import ArticleSidebar from "./ArticleSidebar";

function OtherNews({ items }: { items: PublicNews[] }) {
  if (!items.length) return null;
  return (
    <section
      aria-label="Other news"
      className="min-[769px]:-ml-[calc(52*var(--u))] mt-[calc(100*var(--u))] border-t border-solid border-[#ccc] pt-[calc(36*var(--u))] max-md:mt-0 max-md:pt-6"
    >
      <h2 className="text-[length:max(14px,calc(22*var(--u)))] font-bold uppercase">
        Other news
      </h2>
      <div
        aria-live="polite"
        className="mt-[calc(40*var(--u))] grid grid-cols-[1fr_1.2fr_1.35fr] gap-8 max-md:grid-cols-1 max-md:mt-6"
      >
        {items.map((item) => (
          <Link
            key={item.id}
            href={newsHref(item.slug)!}
            className="min-w-0 [overflow-wrap:anywhere] text-[length:max(20px,calc(40*var(--u)))] leading-tight font-bold hover:underline"
          >
            <span className="line-clamp-2">{item.title}</span>
            <span className="mt-3 grid w-fit place-items-center bg-surface px-3 py-1">
              <Arrow file="vector12.svg" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function MoreNews({ article }: { article: PublicNews }) {
  const { articles } = usePublicNews();
  const recent = articles.filter((row) => row.id !== article.id);
  const ids = new Set(article.relatedIds?.split(","));
  const selected = recent.filter((row) => ids.has(String(row.id)));
  const related = selected.length ? selected : recent.slice(0, 4);
  const others = selected.length
    ? recent.filter((row) => !ids.has(String(row.id)))
    : recent.slice(related.length);
  return (
    <>
      {related.length > 0 && <ArticleSidebar articles={related} />}
      {others.length > 0 && (
        <div className="col-span-full w-full">
          <OtherNews items={others} />
        </div>
      )}
    </>
  );
}
