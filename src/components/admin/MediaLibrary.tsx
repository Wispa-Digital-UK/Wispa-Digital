"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaDetails } from "@/components/admin/MediaDetails";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import { thumbnailOf } from "@/lib/media-kinds";
import { cn } from "@/lib/utils";
import type { MediaLibraryProps } from "@/types/admin";

/** Media Library browser: upload, inspect, edit alt text or a video's poster, copy URL, delete. */
export function MediaLibrary({ items }: MediaLibraryProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        <MediaUploader
          accept="any"
          onUploaded={(uploaded) => {
            setSelectedId(uploaded[0]?.id ?? null);
            router.refresh();
          }}
        />
        {items.length === 0 ? (
          <Card>
            <EmptyState title="Nothing here yet" description="Upload images or videos above, or clear the search to see the whole library." />
          </Card>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-pressed={item.id === selectedId}
                  className={cn(
                    "group block w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
                    item.id === selectedId && "ring-2 ring-accent-500 ring-offset-2",
                  )}
                >
                  <MediaThumb
                    src={thumbnailOf(item)}
                    alt={item.alt || item.filename}
                    video={item.kind === "video"}
                    className="aspect-square shadow-xs transition-[border-color,box-shadow] duration-150 group-hover:border-ink-300 group-hover:shadow-raised"
                    sizes="200px"
                  />
                  <span className="mt-1.5 block truncate text-xs text-ink-600 group-hover:text-ink-900">{item.filename}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside aria-label="Selected file" className="lg:sticky lg:top-6 lg:self-start">
        {selected ? <MediaDetails key={selected.id} item={selected} onDeleted={() => setSelectedId(null)} /> : (
          <Card className="p-6 text-center text-sm text-ink-500">Select a file to see its details.</Card>
        )}
      </aside>
    </div>
  );
}
