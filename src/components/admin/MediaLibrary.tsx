"use client";

import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMediaAction, updateMediaAltAction } from "@/app/admin/media/actions";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { MediaItem } from "@/models/system";

/** Media Library browser: upload, inspect, edit alt text, copy URL, delete. */
export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        <MediaUploader
          onUploaded={(uploaded) => {
            setSelectedId(uploaded[0]?.id ?? null);
            router.refresh();
          }}
        />
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-500">No images here yet.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-pressed={item.id === selectedId}
                  className={cn(
                    "block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
                    item.id === selectedId && "ring-2 ring-accent-500 ring-offset-2",
                  )}
                >
                  <MediaThumb src={item.url} alt={item.alt || item.filename} className="aspect-square" sizes="200px" />
                  <span className="mt-1 block truncate text-xs text-ink-600">{item.filename}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside aria-label="Selected file" className="lg:sticky lg:top-6 lg:self-start">
        {selected ? <MediaDetails key={selected.id} item={selected} onDeleted={() => setSelectedId(null)} /> : (
          <Card className="p-6 text-center text-sm text-ink-500">Select an image to see its details.</Card>
        )}
      </aside>
    </div>
  );
}

function MediaDetails({ item, onDeleted }: { item: MediaItem; onDeleted: () => void }) {
  const router = useRouter();
  const [alt, setAlt] = useState(item.alt);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirm, setConfirm] = useState<{ open: boolean; warning: string | null }>({ open: false, warning: null });
  const [pending, startTransition] = useTransition();
  const { copied, copy } = useCopyToClipboard();

  const saveAlt = () =>
    startTransition(async () => {
      const result = await updateMediaAltAction({ id: item.id, alt });
      setMessage(result.ok ? { tone: "ok", text: "Alt text saved." } : { tone: "error", text: result.message });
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
        // The service reports where the image is still used; ask again with force.
        setConfirm({ open: true, warning: result.message });
      }
    });

  return (
    <Card className="overflow-hidden">
      <MediaThumb src={item.url} alt={item.alt || item.filename} className="aspect-video rounded-none border-0 border-b" sizes="320px" />
      <div className="space-y-4 p-4">
        <div>
          <p className="truncate text-sm font-medium text-ink-950" title={item.filename}>
            {item.filename}
          </p>
          <p className="mt-0.5 text-xs text-ink-500">
            {item.width && item.height ? `${item.width} × ${item.height} · ` : ""}
            {formatBytes(item.sizeBytes)} · {formatDate(item.createdAt)}
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`alt-${item.id}`} className="block text-[13px] font-medium text-ink-800">
            Alt text
          </label>
          <Input id={`alt-${item.id}`} value={alt} onChange={(event) => setAlt(event.target.value)} placeholder="Describe the image" />
          <p className="text-xs text-ink-500">Used when this image is picked. Existing uses keep their own alt text.</p>
          <Button size="sm" variant="secondary" onClick={saveAlt} disabled={pending || alt === item.alt}>
            Save alt text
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
        title="Delete this image?"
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
            {confirm.warning} Pages using it will show a broken image until you replace it.
          </p>
        ) : null}
      </Modal>
    </Card>
  );
}
