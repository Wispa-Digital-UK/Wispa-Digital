"use client";

import { CheckCircle2, Loader2, UploadCloud, XCircle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { acceptFor } from "@/lib/media-kinds";
import { cn } from "@/lib/utils";
import type { MediaUploaderProps, UploadProgress } from "@/types/admin";

const PROMPTS = { image: "Drop images here", video: "Drop a video here", any: "Drop images or videos here" } as const;

const LIMITS = {
  image: "PNG, JPG, WebP, GIF, AVIF, SVG or ICO · up to 10 MB · optimised to WebP automatically",
  video: "MP4 or WebM · compressed to 1080p automatically · for long videos use a YouTube link",
  any: "Images up to 10 MB, optimised to WebP · MP4 or WebM video, compressed automatically",
} as const;

const STATUS_TEXT: Partial<Record<UploadProgress["status"], string>> = { optimising: "optimising…", saving: "saving…" };

const statusText = (item: UploadProgress) =>
  item.status === "compressing" ? `compressing ${Math.round((item.progress ?? 0) * 100)}%…` : STATUS_TEXT[item.status];

/** Drop zone + file button. Uploads straight to Supabase Storage; images are then optimised on the server. */
export function MediaUploader({ onUploaded, multiple = true, compact = false, accept = "image" }: MediaUploaderProps) {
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
          "flex cursor-pointer flex-col items-center justify-center rounded-card border border-dashed border-ink-300 bg-card text-center transition-colors duration-200",
          "hover:border-accent-400 hover:bg-accent-50/40 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-500",
          dragging && "border-accent-500 bg-accent-50",
          compact ? "px-4 py-5" : "px-6 py-10",
        )}
      >
        <span className="grid size-10 place-items-center rounded-xl border border-line bg-card shadow-soft" aria-hidden="true">
          {uploading ? <Loader2 className="size-5 animate-spin text-accent-600" /> : <UploadCloud className="size-5 text-ink-500" />}
        </span>
        <span className="mt-3 text-sm font-medium text-ink-900">
          {uploading ? "Uploading…" : <>{PROMPTS[accept]} or <span className="text-accent-700 underline underline-offset-2">browse</span></>}
        </span>
        <span className="mt-1 text-xs text-ink-500">{LIMITS[accept]}</span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={acceptFor(accept)}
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
              {item.status !== "done" && item.status !== "error" ? (
                <Loader2 className="size-4 animate-spin text-ink-400" aria-hidden="true" />
              ) : item.status === "done" ? (
                <CheckCircle2 className="size-4 text-success-600" aria-hidden="true" />
              ) : (
                <XCircle className="size-4 text-danger-600" aria-hidden="true" />
              )}
              <span className="truncate text-ink-800">{item.name}</span>
              {statusText(item) ? <span className="shrink-0 tabular-nums text-ink-500">{statusText(item)}</span> : null}
              {item.error ? <span className="text-danger-600">: {item.error}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
