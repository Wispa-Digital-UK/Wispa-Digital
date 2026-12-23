"use client";

import { CheckCircle2, Loader2, Paperclip, RotateCw, UploadCloud } from "lucide-react";
import { useId, useState } from "react";
import { ATTACHMENT_ACCEPT } from "@/config/options";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { useFieldError } from "@/hooks/useFieldError";
import { fileProblem } from "@/lib/file-check";
import { uploadProjectFile } from "@/lib/project-upload";
import { cn, formatBytes } from "@/lib/utils";
import type { ProjectFileFieldProps } from "@/types/admin";

/**
 * Picks one file and uploads it at once, straight to the client's private folder. The form then sends only where it
 * landed (as JSON in a hidden `file` input); the server checks the folder, type and size before saving. When the
 * upload fails, the message says why and the same file can be tried again.
 */
export function ProjectFileField({ projectId, kind, label, hint, current }: ProjectFileFieldProps) {
  const id = useId();
  const serverError = useFieldError("file");
  const [file, setFile] = useState<{ path: string; filename: string; size: number } | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [retry, setRetry] = useState<File | null>(null);
  const error = problem ?? serverError;

  const pick = async (picked: File | undefined) => {
    if (!picked) return;
    setRetry(null);
    const refused = fileProblem(picked, PROJECT_FILE_RULES);
    if (refused) {
      setProblem(refused);
      return;
    }
    setProblem(null);
    setUploading(picked.name);
    try {
      const uploaded = await uploadProjectFile(projectId, kind, picked);
      setFile({ ...uploaded, size: picked.size });
    } catch (failure) {
      setFile(null);
      setRetry(picked);
      setProblem(failure instanceof Error ? failure.message : "The file didn't upload. Please try again.");
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="grid gap-1.5" aria-busy={uploading ? true : undefined}>
      <span id={`${id}-label`} className="text-[13px] font-medium text-ink-800">
        {label}
      </span>
      <input type="hidden" name="file" value={file ? JSON.stringify({ path: file.path, filename: file.filename }) : ""} />
      <label
        className={cn(
          "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3.5 transition-colors duration-150 hover:bg-ink-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500",
          error ? "border-danger-500/50" : "border-ink-300",
          uploading && "pointer-events-none opacity-70",
        )}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void pick(event.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept={ATTACHMENT_ACCEPT}
          className="sr-only"
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-hint`}
          aria-invalid={error ? true : undefined}
          disabled={Boolean(uploading)}
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-500/10 text-accent-600" aria-hidden="true">
          {uploading ? <Loader2 className="size-4 animate-spin" /> : file ? <CheckCircle2 className="size-4" /> : <UploadCloud className="size-4" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink-900">
            {uploading ? `Uploading ${uploading}…` : file ? file.filename : current ? "Choose a new file to replace it" : "Drop a file here, or choose one"}
          </span>
          <span id={`${id}-hint`} className="block truncate text-xs text-ink-500">
            {file ? `${formatBytes(file.size)} · uploaded` : (hint ?? `PDF, Office, images, text or zip · up to ${formatBytes(PROJECT_FILE_RULES.maxBytes)}`)}
          </span>
        </span>
      </label>
      {current && !file ? (
        <p className="flex items-center gap-1.5 text-xs text-ink-500">
          <Paperclip className="size-3" aria-hidden="true" /> Now: {current}
        </p>
      ) : null}
      {uploading ? <p className="text-xs text-ink-500">Saving waits until the upload finishes.</p> : null}
      {error ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-[13px] text-danger-600" role="alert">
            {error}
          </p>
          {retry && !uploading ? (
            <button type="button" onClick={() => void pick(retry)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-accent-700 hover:bg-accent-50">
              <RotateCw className="size-3.5" aria-hidden="true" /> Try again
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
