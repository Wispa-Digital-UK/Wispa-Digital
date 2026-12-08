"use client";

import { ImageIcon, Link2, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { mediaToImageRef } from "@/models/system";
import type { ImageRef } from "@/types/content";

interface ImagePickerProps {
  value: ImageRef | null;
  onChange: (value: ImageRef | null) => void;
  /** id for the alt input, so a <label> can point at it. */
  id?: string;
  invalid?: boolean;
}

/** Controlled image control: library picker, optional URL fallback, alt text. */
export function ImagePicker({ value, onChange, id, invalid }: ImagePickerProps) {
  const fallbackId = useId();
  const altId = id ?? fallbackId;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [url, setUrl] = useState("");

  const applyUrl = () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    onChange({ src: trimmed, alt: value?.alt ?? "", width: null, height: null, mediaId: null });
    setUrl("");
    setUrlMode(false);
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex gap-3 rounded-lg border border-ink-200 bg-white p-2.5">
          <MediaThumb src={value.src} alt={value.alt} className="size-20 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate text-xs text-ink-500" title={value.src}>
              {value.mediaId ? "From media library" : "External URL"} · {value.src.split("/").pop()}
            </p>
            <div>
              <label htmlFor={altId} className="sr-only">
                Alt text
              </label>
              <Input
                id={altId}
                value={value.alt}
                aria-invalid={invalid || undefined}
                placeholder="Alt text: describe the image for screen readers"
                onChange={(event) => onChange({ ...value, alt: event.target.value })}
                className="h-8 text-[13px]"
              />
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
                Replace
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onChange(null)} aria-label="Remove image">
                <Trash2 aria-hidden="true" /> Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)} aria-invalid={invalid || undefined}>
            <ImageIcon aria-hidden="true" /> Choose image
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setUrlMode((v) => !v)} aria-expanded={urlMode}>
            <Link2 aria-hidden="true" /> Use a URL
          </Button>
        </div>
      )}

      {urlMode && !value ? (
        <div className="flex gap-2">
          <Input
            type="url"
            value={url}
            placeholder="https://…"
            aria-label="Image URL"
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyUrl();
              }
            }}
            className="h-8 text-[13px]"
          />
          <Button size="sm" onClick={applyUrl}>
            Use
          </Button>
        </div>
      ) : null}

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={([item]) => {
          if (item) onChange({ ...mediaToImageRef(item), alt: item.alt || value?.alt || "" });
        }}
      />
    </div>
  );
}
