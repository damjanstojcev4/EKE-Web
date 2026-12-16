import { useId, useState, type ChangeEvent } from "react";
import MarkdownContent from "@/components/news/MarkdownContent";
import s from "./admin.module.css";

export default function MarkdownField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const id = useId();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const maxLength = 10000;

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setError("");
    if (!/\.(md|markdown)$/i.test(file.name) || file.size > maxLength * 4 + 3) {
      setError("Choose a .md or .markdown file with up to 10,000 characters.");
      return;
    }

    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true })
        .decode(await file.arrayBuffer())
        .replace(/\r\n?/g, "\n");
      if (!input.isConnected) return;
      if (text.length > maxLength) {
        setError("The file exceeds the 10,000-character limit.");
      } else if (!text.trim()) {
        setError("The file has no content.");
      } else {
        onChange(text);
      }
    } catch {
      if (input.isConnected) setError("The file could not be read as UTF-8 Markdown.");
    } finally {
      if (input.isConnected) setReading(false);
    }
  }

  return (
    <div className={`${s.full} ${s.markdownField}`}>
      <label htmlFor={id}>{label}{required && " *"}</label>
      <textarea
        id={id}
        rows={6}
        required={required}
        maxLength={maxLength}
        value={value}
        readOnly={reading}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={`${id}-help`}
      />
      <p id={`${id}-help`}>
        Use **bold**, *italic*, - for bullets, 1. for numbered lists, or ## for headings.
      </p>
      <label htmlFor={`${id}-file`}>Import {label.toLowerCase()} from a Markdown file</label>
      <input
        id={`${id}-file`}
        type="file"
        accept=".md,.markdown"
        disabled={reading}
        onChange={importFile}
      />
      <p>Importing replaces the text in this field.</p>
      {error && <p role="alert">{error}</p>}
      {value.trim() && (
        <details>
          <summary>Preview {label.toLowerCase()}</summary>
          <MarkdownContent text={value} />
        </details>
      )}
    </div>
  );
}
