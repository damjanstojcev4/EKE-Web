import { useState } from "react";
import MarkdownField from "./MarkdownField";
import s from "./admin.module.css";

export default function ArticleContentField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [editBlocks, setEditBlocks] = useState(false);
  let blocks: unknown[] | null = null;
  try {
    const parsed: unknown = JSON.parse(value.trim() || "[]");
    if (Array.isArray(parsed)) blocks = parsed;
  } catch {
    // Keep invalid JSON editable so the editor can correct it.
  }

  if (editBlocks || !blocks) {
    return (
      <div className={`${s.full} ${s.markdownField}`}>
        <label>
          Article content (JSON blocks)
          <textarea rows={6} value={value} onChange={(event) => onChange(event.target.value)} />
        </label>
        <button type="button" onClick={() => setEditBlocks(false)}>
          Return to Markdown editor
        </button>
      </div>
    );
  }

  const last = blocks.at(-1);
  const markdown = last && typeof last === "object" &&
    "type" in last && last.type === "markdown" &&
    "text" in last && typeof last.text === "string" ? last.text : null;
  const existing = markdown === null ? blocks : blocks.slice(0, -1);

  return (
    <>
      {existing.length > 0 && (
        <div className={s.full}>
          <button type="button" onClick={() => setEditBlocks(true)}>
            Edit existing article blocks
          </button>
        </div>
      )}
      <MarkdownField
        label={existing.length ? "Additional article content" : "Article content"}
        value={markdown ?? ""}
        onChange={(text) => onChange(JSON.stringify(
          text ? [...existing, { type: "markdown", text }] : existing,
        ))}
      />
    </>
  );
}
