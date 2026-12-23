"use client";

import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMediaAction, updateMediaAltAction } from "@/app/admin/(shell)/media/actions";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { VideoPosterEditor } from "@/components/admin/VideoPosterEditor";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Card } from "@/components/ui/card";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { formatDuration } from "@/lib/media-kinds";
import { cn, formatBytes } from "@/lib/utils";
import type { MediaDeleteConfirm, MediaDetailsProps, StatusMessage } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/** Details panel for one library file: what optimisation saved, alt text (or a video's title and poster), copy URL, delete. */
export function MediaDetails({ item, onDeleted }: MediaDetailsProps) {
  const isVideo = item.kind === "video";
  const saved = item.originalSizeBytes ? Math.round((1 - item.sizeBytes / item.originalSizeBytes) * 100) : null;
  const router = useRouter();
  const [alt, setAlt] = useState(item.alt);
  const [message, setMessage] = useState<StatusMessage | null>(null);
  const [confirm, setConfirm] = useState<MediaDeleteConfirm>({ open: false, warning: null });
  const [pending, startTransition] = useTransition();
  const { copied, copy } = useCopyToClipboard();

  const saveAlt = () =>
    startTransition(async () => {
      const result = await updateMediaAltAction({ id: item.id, alt });
      setMessage(result.ok ? { tone: "ok", text: isVideo ? "Title saved." : "Alt text saved." } : { tone: "error", text: result.message });
      if (result.ok) router.refresh();
    });

  const remove = (force: boolean) =>
    startTransition(async () => {
      const result = await deleteMediaAction(item.id, force);
      if (result.ok) {
        setConfirm({ open: false, warning: null });
        onDeleted();
        router.refresh();
      } else {
        // The service reports where the file is still used; ask again with force.
        setConfirm({ open: true, warning: result.message });
      }
    });

  return (
    <Card className="overflow-hidden">
      {isVideo ? (
        <VideoPosterEditor item={item} onSaved={() => router.refresh()} />
      ) : (
        <MediaThumb src={item.url} alt={item.alt || item.filename} className="aspect-video rounded-none border-0 border-b" sizes="320px" />
      )}
      <div className="space-y-4 p-4">
        <div>
          <p className="truncate text-sm font-medium text-ink-950" title={item.filename}>
            {item.filename}
          </p>
          <p className="mt-0.5 text-xs text-ink-500">
            {item.width && item.height ? `${item.width} × ${item.height} · ` : ""}
            {item.durationSeconds !== null ? `${formatDuration(item.durationSeconds)} · ` : ""}
            {formatBytes(item.sizeBytes)} · <LocalTime value={item.createdAt} format="date" />
          </p>
          {item.originalSizeBytes && saved !== null ? (
            <p className="mt-2 rounded-lg bg-success-50 px-2.5 py-1.5 text-xs text-success-700">
              Optimised from {formatBytes(item.originalSizeBytes)} to {formatBytes(item.sizeBytes)}
              {saved > 0 ? ` (${saved}% smaller)` : ""} · {isVideo ? "MP4, H.264" : `WebP at ${item.variantWidths.join(", ")} px`}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`alt-${item.id}`} className="block text-[13px] font-medium text-ink-800">
            {isVideo ? "Title" : "Alt text"}
          </label>
          <Input
            id={`alt-${item.id}`}
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            placeholder={isVideo ? "What the video shows" : "Describe the image"}
          />
          <p className="text-xs text-ink-500">
            {isVideo
              ? "Read out to screen readers in place of the video."
              : "Used when this image is picked. Existing uses keep their own alt text."}
          </p>
          <Button size="sm" variant="secondary" onClick={saveAlt} disabled={pending || alt === item.alt}>
            Save {isVideo ? "title" : "alt text"}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-4">
          <Button size="sm" variant="secondary" onClick={() => copy(item.url)}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? "Copied" : "Copy URL"}
          </Button>
          <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-700 hover:bg-ink-100">
            <ExternalLink className="size-4" aria-hidden="true" /> Open
          </a>
          <Button size="sm" variant="ghost" className="text-danger-600 hover:bg-danger-50 hover:text-danger-700" onClick={() => setConfirm({ open: true, warning: null })}>
            <Trash2 aria-hidden="true" /> Delete
          </Button>
        </div>

        <p aria-live="polite" className={cn("text-[13px]", message?.tone === "error" ? "text-danger-600" : "text-success-600")}>
          {message?.text}
        </p>
      </div>

      <Modal
        open={confirm.open}
        onClose={() => setConfirm({ open: false, warning: null })}
        title={`Delete this ${isVideo ? "video" : "image"}?`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm({ open: false, warning: null })} disabled={pending}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => remove(Boolean(confirm.warning))} disabled={pending}>
              {pending ? "Deleting…" : confirm.warning ? "Delete anyway" : "Delete"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          <strong>{item.filename}</strong> will be removed from storage. This can&apos;t be undone.
        </p>
        {confirm.warning ? (
          <p className="mt-3 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-600" role="alert">
            {confirm.warning} Pages using it will show a broken {isVideo ? "video" : "image"} until you replace it.
          </p>
        ) : null}
      </Modal>
    </Card>
  );
}
