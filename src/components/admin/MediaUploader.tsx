"use client";

import { CheckCircle2, Loader2, UploadCloud, XCircle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/models/system";

interface MediaUploaderProps {
  onUploaded: (items: MediaItem[]) => void;
  multiple?: boolean;
  compact?: boolean;
}

/** Drop zone + file button. Uploads straight to Supabase Storage. */
export function MediaUploader({ onUploaded, multiple = true, compact = false }: MediaUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { upload, uploading, progress } = useMediaUpload();

  const handleFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    const items = await upload(multiple ? files : files.slice(0, 1));
    if (items.length > 0) onUploaded(items);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void handleFiles(event.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed border-ink-200 bg-white text-center transition-colors duration-200",
          "hover:border-accent-400 hover:bg-accent-50/40 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-500",
          dragging && "border-accent-500 bg-accent-50",
          compact ? "px-4 py-5" : "px-6 py-10",
        )}
      >
        {uploading ? (
          <Loader2 className="size-6 animate-spin text-accent-600" aria-hidden="true" />
        ) : (
          <UploadCloud className="size-6 text-ink-400" aria-hidden="true" />
        )}
        <span className="mt-2 text-sm font-medium text-ink-900">
          {uploading ? "Uploading…" : <>Drop images here or <span className="text-accent-700 underline">browse</span></>}
        </span>
        <span className="mt-1 text-xs text-ink-500">PNG, JPG, WebP, GIF, AVIF, SVG or ICO · up to 10 MB</span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*,.ico"
          multiple={multiple}
          disabled={uploading}
          className="sr-only"
          onChange={(event) => void handleFiles(event.target.files)}
        />
      </label>

      {progress.length > 0 ? (
        <ul className="mt-3 space-y-1.5" aria-live="polite">
          {progress.map((item, index) => (
            <li key={`${item.name}-${index}`} className="flex items-center gap-2 text-[13px]">
              {item.status === "uploading" ? (
                <Loader2 className="size-4 animate-spin text-ink-400" aria-hidden="true" />
              ) : item.status === "done" ? (
                <CheckCircle2 className="size-4 text-success-600" aria-hidden="true" />
              ) : (
                <XCircle className="size-4 text-danger-600" aria-hidden="true" />
              )}
              <span className="truncate text-ink-800">{item.name}</span>
              {item.error ? <span className="text-danger-600">: {item.error}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
