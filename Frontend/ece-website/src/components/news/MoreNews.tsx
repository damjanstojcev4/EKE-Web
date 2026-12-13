import Link from "next/link";
import { useEffect, useState } from "react";
import { Arrow } from "@/components/ui";
import { apiRequest, type Page } from "@/lib/api/client";
import { useApi } from "@/lib/api/use-api";
import { newsHref, type PublicNews } from "@/lib/api/news";
import ArticleSidebar from "./ArticleSidebar";

function OtherNews({ items }: { items: PublicNews[] }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(items.length / 3);
  const current = Math.min(page, pages - 1);
  if (!pages) return null;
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
        {items.slice(current * 3, current * 3 + 3).map((item) => (
          <Link
            key={item.id}
            href={newsHref(item.slug)!}
            className="min-w-0 text-[length:max(20px,calc(40*var(--u)))] leading-tight font-bold hover:underline"
          >
            <span className="line-clamp-2">{item.title}</span>
            <span className="mt-3 grid w-fit place-items-center bg-surface px-3 py-1">
              <Arrow file="vector12.svg" />
            </span>
          </Link>
        ))}
      </div>
      {pages > 1 && (
        <div className="mt-4 flex justify-center">
          {Array.from({ length: pages }, (_, i) => (
            <button
              type="button"
              key={i}
              aria-label={`Other news page ${i + 1}`}
              aria-current={i === current ? "page" : undefined}
              onClick={() => setPage(i)}
              className="grid size-9 place-items-center border-0 bg-transparent"
            >
              <span
                className={`size-[max(10px,calc(14*var(--u)))] rounded-full ${i === current ? "bg-brand-blue" : "bg-current"}`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default function MoreNews({ article }: { article: PublicNews }) {
  const { data } = useApi<Page<PublicNews>>("/news/public?page=0&size=14");
  const [selected, setSelected] = useState<PublicNews[]>([]);
  useEffect(() => {
    let active = true;
    const ids = [
      ...new Set(
        (article.relatedIds || "")
          .split(",")
          .filter((id) => /^\d+$/.test(id) && Number(id) !== article.id),
      ),
    ].slice(0, 12);
    if (!ids.length) return;
    Promise.all(
      ids.map((id) =>
        apiRequest<PublicNews>("/news/public/" + id).catch(() => null),
      ),
    ).then((rows) => {
      if (active)
        setSelected(
          rows.filter(
            (row): row is PublicNews => !!row?.title && !!newsHref(row.slug),
          ),
        );
    });
    return () => {
      active = false;
    };
  }, [article.id, article.relatedIds]);
  const recent = (data?.content || []).filter(
    (row) =>
      row.id !== article.id &&
      row.title &&
      newsHref(row.slug) &&
      !selected.some((item) => item.id === row.id),
  );
  const related = selected.length ? selected : recent.slice(0, 4);
  const others = selected.length ? recent : recent.slice(4);
  return (
    <>
      {related.length > 0 && <ArticleSidebar articles={related} />}
      {others.length > 0 && (
        <div className="col-span-full w-full">
          <OtherNews items={others.slice(0, 9)} />
        </div>
      )}
    </>
  );
}
