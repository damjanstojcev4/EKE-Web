"use client";

import { useRef, useState } from "react";
import { apiRequest } from "@/lib/admin-api";
import s from "./admin.module.css";

type Logo = { name: string; url: string; alt: string };
export default function ProjectLogos({
  value,
  onChange,
  onBusy,
  onError,
}: {
  value: string;
  onChange: (value: string) => void;
  onBusy: (busy: boolean) => void;
  onError: (error: unknown) => void;
}) {
  const [busy, setBusy] = useState(false);
  const uploading = useRef(false);
  const [error, setError] = useState("");
  let logos: Logo[] = [];
  try {
    logos = JSON.parse(value || "[]");
  } catch {
    /* Preserve the draft on invalid legacy JSON. */
  }
  if (!Array.isArray(logos)) logos = [];
  function change(items: Logo[]) {
    onChange(JSON.stringify(items));
  }
  async function upload(files: File[], replace?: number) {
    if (!files.length || uploading.current) return;
    if (replace === undefined && logos.length + files.length > 8) {
      setError("A project can have at most 8 partner logos.");
      return;
    }
    if (files.some(file => !/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024)) {
      setError("Choose a PNG, JPG, WebP or GIF image up to 5 MB.");
      return;
    }
    uploading.current = true;
    setBusy(true);
    onBusy(true);
    setError("");
    const next = [...logos];
    try {
      for (const file of files) {
        if (
          !/^image\/(png|jpeg|webp|gif)$/.test(file.type) ||
          file.size > 5 * 1024 * 1024
        )
          throw new Error("Choose a PNG, JPG, WebP or GIF image up to 5 MB.");
        const body = new FormData();
        body.append("file", file);
        const result = await apiRequest<{ url: string }>("/projects/media", {
          method: "POST",
          body,
        });
        const logo = { name: "", alt: "", url: result.url };
        if (replace !== undefined)
          next[replace] = { ...next[replace], url: result.url };
        else next.push(logo);
        // Keep every successful upload in the draft if a later upload fails.
        change([...next]);
      }
    } catch (cause) {
      setError((cause as Error).message);
      onError(cause);
    } finally {
      uploading.current = false;
      setBusy(false);
      onBusy(false);
    }
  }
  return (
    <div className={s.full}>
      <p aria-live="polite">Partner logos ({logos.length}/8)</p>
      <p>
        PNG, JPG, WebP or GIF · up to 5 MB each. Displayed in the order below.
      </p>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Uploading partner logos…</p>}
      <ol className={s.logoGrid}>
        {logos.map((logo, index) => (
          <li key={index} className={s.upload}>
            <img
              src={logo.url}
              alt={logo.alt || `Partner logo ${index + 1}`}
              width={100}
              height={100}
              className={s.logoPreview}
            />
            <label>
              Replace partner logo {index + 1}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={busy}
                onChange={(e) => {
                  void upload(Array.from(e.target.files || []), index);
                  e.target.value = "";
                }}
              />
            </label>
            <div className={s.logoActions}>
              <button
                className={s.secondary}
                type="button"
                disabled={busy || index === 0}
                onClick={() => {
                  const next = [...logos];
                  [next[index - 1], next[index]] = [
                    next[index],
                    next[index - 1],
                  ];
                  change(next);
                }}
              >
                Move logo {index + 1} up
              </button>
              <button
                className={s.secondary}
                type="button"
                disabled={busy || index === logos.length - 1}
                onClick={() => {
                  const next = [...logos];
                  [next[index + 1], next[index]] = [
                    next[index],
                    next[index + 1],
                  ];
                  change(next);
                }}
              >
                Move logo {index + 1} down
              </button>
              <button
                className={s.secondary}
                type="button"
                disabled={busy}
                onClick={() => change(logos.filter((_, i) => i !== index))}
              >
                Remove partner logo {index + 1}
              </button>
            </div>
          </li>
        ))}
      </ol>
      {logos.length >= 8 && <p role="status">Maximum of 8 logos reached. Remove a logo to add another.</p>}
      {!logos.length && <p>No partner logos yet. Add up to 8 logos.</p>}
      <label>
        Add partner logos
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif"
          disabled={busy || logos.length >= 8}
          onChange={(e) => {
            void upload(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
      </label>
    </div>
  );
}
