"use client";

import { Paperclip, X } from "lucide-react";
import { useId, useRef } from "react";
import { ATTACHMENT_ACCEPT, MAX_ATTACHMENTS } from "@/config/options";
import { formatBytes } from "@/lib/utils";
import type { FilePickerProps } from "@/types/portal";

/** Picks up to three files for a message. Type and size are checked when sending (and again on the server). */
export function FilePicker({ files, onChange, disabled, error }: FilePickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const full = files.length >= MAX_ATTACHMENTS;

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        multiple
        accept={ATTACHMENT_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          onChange([...files, ...picked].slice(0, MAX_ATTACHMENTS));
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled || full}
        onClick={() => input.current?.click()}
        aria-describedby={error ? errorId : undefined}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-dashed border-ink-300 px-3 text-[13px] font-medium text-ink-600 transition-colors hover:border-accent-500 hover:text-ink-950 disabled:pointer-events-none disabled:opacity-50"
      >
        <Paperclip className="size-4" aria-hidden="true" />
        {full ? `${MAX_ATTACHMENTS} files attached` : "Attach files"}
        <span className="text-xs font-normal text-ink-400">PDF, Office, images, text or zip · up to 10 MB</span>
      </button>
      {files.length ? (
        <ul className="flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-paper py-1 pr-1 pl-2.5 text-xs text-ink-700 ring-1 ring-line ring-inset">
              <span className="min-w-0 truncate">{file.name}</span> <span className="shrink-0 text-ink-400">{formatBytes(file.size)}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(files.filter((_, i) => i !== index))}
                className="grid size-8 shrink-0 place-items-center rounded-md text-ink-400 hover:bg-ink-100 hover:text-ink-900"
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p id={errorId} className="text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
