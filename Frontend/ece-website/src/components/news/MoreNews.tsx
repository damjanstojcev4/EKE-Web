import { usePublicNews } from "./usePublicNews";
import type { PublicNews } from "@/lib/api/news";
import ArticleSidebar from "./ArticleSidebar";

export default function MoreNews({ article }: { article: PublicNews }) {
  const { articles } = usePublicNews();
  const recent = articles.filter((row) => row.id !== article.id);
  const ids = new Set(article.relatedIds?.split(","));
  const selected = recent.filter((row) => ids.has(String(row.id)));
  const related = (selected.length ? selected : recent).slice(0, 3);

  return related.length > 0 ? <ArticleSidebar articles={related} /> : null;
}
