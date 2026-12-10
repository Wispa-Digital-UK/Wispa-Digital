"use client";

import { Check, Loader2, Search } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { listMediaAction } from "@/app/admin/(shell)/media/actions";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { thumbnailOf } from "@/lib/media-kinds";
import { cn } from "@/lib/utils";
import type { MediaPickerProps } from "@/types/admin";
import type { MediaItem } from "@/types/models/system";

const NOUNS = { image: ["image", "images"], video: ["video", "videos"], any: ["file", "files"] } as const;

/** Media Library browser used by every image and video field in the admin. */
export function MediaPicker({ open, onClose, onSelect, multiple = false, title, accept = "image" }: MediaPickerProps) {
  const [noun, nouns] = NOUNS[accept];
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();

  const load = useCallback((nextPage: number, query: string, append: boolean) => {
    startLoading(async () => {
      const result = await listMediaAction({ page: nextPage, search: query || undefined, kind: accept === "any" ? undefined : accept });
      if (!result.ok || !result.data) {
        setError(result.ok ? "Could not load media." : result.message);
        return;
      }
      const data = result.data;
      setError(null);
      setItems((current) => (append ? [...current, ...data.items] : data.items));
      setTotal(data.total);
      setPage(nextPage);
    });
  }, [accept]);

  // Load (and debounce searches) while the dialog is open.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => load(1, search, false), search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [open, search, load]);

  const close = () => {
    setSelected([]);
    onClose();
  };

  const toggle = (item: MediaItem) => {
    if (!multiple) {
      onSelect([item]);
      close();
      return;
    }
    setSelected((current) => (current.some((s) => s.id === item.id) ? current.filter((s) => s.id !== item.id) : [...current, item]));
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title ?? `Choose ${accept === "image" ? "an" : "a"} ${noun}`}
      description={`Upload a new ${noun} or pick one from the library.`}
      size="xl"
      footer={
        multiple ? (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={selected.length === 0}
              onClick={() => {
                onSelect(selected);
                close();
              }}
            >
              Add {selected.length || ""} {selected.length === 1 ? noun : nouns}
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="space-y-4">
        <MediaUploader
          compact
          accept={accept}
          multiple={multiple}
          onUploaded={(uploaded) => {
            if (!multiple) {
              onSelect(uploaded.slice(0, 1));
              close();
              return;
            }
            setItems((current) => [...uploaded, ...current]);
            setSelected((current) => [...current, ...uploaded]);
          }}
        />

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <Input
            type="search"
            placeholder="Search by file name or alt text"
            aria-label="Search media"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>

        {error ? <p className="text-sm text-danger-600" role="alert">{error}</p> : null}

        {items.length === 0 && !loading ? (
          <p className="py-8 text-center text-sm text-ink-500">{search ? `No ${nouns} match your search.` : `No ${nouns} yet. Upload your first ${noun} above.`}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {items.map((item) => {
              const isSelected = selected.some((s) => s.id === item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggle(item)}
                    aria-pressed={multiple ? isSelected : undefined}
                    className={cn(
                      "group relative block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
                      isSelected && "ring-2 ring-accent-500 ring-offset-2",
                    )}
                  >
                    <MediaThumb
                      src={thumbnailOf(item)}
                      alt={item.alt || item.filename}
                      video={item.kind === "video"}
                      className="aspect-square group-hover:border-accent-400"
                    />
                    {isSelected ? (
                      <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-accent-400 text-on-accent">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                    ) : null}
                    <span className="mt-1 block truncate text-xs text-ink-600">{item.filename}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex justify-center">
          {loading ? (
            <Loader2 className="size-5 animate-spin text-ink-400" aria-label="Loading" />
          ) : items.length < total ? (
            <Button variant="secondary" size="sm" onClick={() => load(page + 1, search, true)}>
              Load more
            </Button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
