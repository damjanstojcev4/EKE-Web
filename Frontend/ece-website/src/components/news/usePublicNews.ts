import { useEffect, useState } from "react";
import { apiRequest, type Page } from "@/lib/api/client";
import { newsHref, type PublicNews } from "@/lib/api/news";

// Preserve the public API's publishedAt DESC, id DESC order across pages.
// Media discovery and related article selection use the full feed.
export function usePublicNews() {
  const [items, setItems] = useState<PublicNews[]>([]);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadNews() {
      const rows = new Map<PublicNews["id"], PublicNews>();
      for (let page = 0; active; page++) {
        const data = await apiRequest<Page<PublicNews>>(
          `/news/public?page=${page}&size=100`,
        );
        if (!active) return;
        for (const article of data.content) rows.set(article.id, article);
        if (!data.content.length || page + 1 >= (data.totalPages ?? 1)) break;
      }
      if (active) {
        setItems([...rows.values()]);
        setLoading(false);
      }
    }
    loadNews().catch((err) => {
      if (active) {
        setError(err.message);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const articles = items.filter(
    (item) =>
      item.placement !== "BIG_STORY" &&
      item.placement !== "MEDIA" &&
      item.title &&
      newsHref(item.slug),
  );
  return { items, articles, loading, error };
}
