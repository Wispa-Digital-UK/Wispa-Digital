"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { DragHandle } from "@/components/admin/data-table/DragHandle";
import { DragNote } from "@/components/admin/DragNote";
import { IconButton } from "@/components/admin/IconButton";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAnyError } from "@/hooks/useAnyError";
import { useDragOrder } from "@/hooks/useDragOrder";
import { moveItem } from "@/lib/array";
import { mediaToImageRef } from "@/models/system";
import type { GalleryFieldProps } from "@/types/admin";

export function GalleryField({ name, label, hint, className, defaultValue }: GalleryFieldProps) {
  const [images, setImages] = useState(defaultValue);
  const [pickerOpen, setPickerOpen] = useState(false);
  const error = useAnyError(name);

  const { listRef, handle, note } = useDragOrder<HTMLUListElement>({
    onMove: (from, to) => setImages((current) => moveItem(current, from, to - from)),
  });

  return (
    <fieldset className={className}>
      <legend className="text-[13px] font-medium text-ink-800">{label}</legend>
      {hint ? <p className="mt-0.5 text-[13px] text-ink-500">{hint}</p> : null}
      <ul ref={listRef} className="mt-2 grid gap-3 sm:grid-cols-2">
        {images.map((image, index) => (
          <li key={`${image.src}-${index}`} className="flex gap-2.5 rounded-lg border border-ink-200 bg-card p-2 data-dragging:shadow-lift">
            <DragHandle {...handle(index, image.alt || `Image ${index + 1}`)} className="-mr-1 self-center" />
            <MediaThumb src={image.src} alt={image.alt} className="size-16 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Input
                value={image.alt}
                aria-label={`Alt text for image ${index + 1}`}
                placeholder="Alt text"
                onChange={(event) =>
                  setImages((current) => current.map((img, i) => (i === index ? { ...img, alt: event.target.value } : img)))
                }
                className="h-8 text-[13px]"
              />
              <IconButton label="Remove image" onClick={() => setImages((current) => current.filter((_, i) => i !== index))}>
                <Trash2 />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
      <DragNote {...note} />
      <Button variant="secondary" size="sm" className="mt-3" onClick={() => setPickerOpen(true)}>
        <Plus aria-hidden="true" /> Add images
      </Button>
      {error ? <p className="mt-1.5 text-[13px] text-danger-600" role="alert">{error}</p> : null}
      <input type="hidden" name={name} value={JSON.stringify(images)} />
      <MediaPicker
        multiple
        title="Add gallery images"
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => setImages((current) => [...current, ...items.map(mediaToImageRef)])}
      />
    </fieldset>
  );
}
