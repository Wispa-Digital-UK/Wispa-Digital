"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/admin/IconButton";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAnyError } from "@/hooks/useAnyError";
import { moveItem } from "@/lib/array";
import { mediaToImageRef } from "@/models/system";
import type { GalleryFieldProps } from "@/types/admin";

export function GalleryField({ name, label, hint, className, defaultValue }: GalleryFieldProps) {
  const [images, setImages] = useState(defaultValue);
  const [pickerOpen, setPickerOpen] = useState(false);
  const error = useAnyError(name);

  const move = (index: number, delta: number) => setImages((current) => moveItem(current, index, delta));

  return (
    <fieldset className={className}>
      <legend className="text-[13px] font-medium text-ink-800">{label}</legend>
      {hint ? <p className="mt-0.5 text-[13px] text-ink-500">{hint}</p> : null}
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {images.map((image, index) => (
          <li key={`${image.src}-${index}`} className="flex gap-2.5 rounded-lg border border-ink-200 bg-card p-2">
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
              <div className="flex gap-1">
                <IconButton label="Move left" disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp className="-rotate-90" />
                </IconButton>
                <IconButton label="Move right" disabled={index === images.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown className="-rotate-90" />
                </IconButton>
                <IconButton label="Remove image" onClick={() => setImages((current) => current.filter((_, i) => i !== index))}>
                  <Trash2 />
                </IconButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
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
