"use client";

import { Film, Link2, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { youtubeId } from "@/lib/media-kinds";
import { mediaToVideoRef } from "@/models/system";
import type { VideoPickerProps } from "@/types/admin";

/** Controlled video control: a library upload or a YouTube link, with the title screen readers hear. */
export function VideoPicker({ value, onChange, id, invalid }: VideoPickerProps) {
  const fallbackId = useId();
  const titleId = id ?? fallbackId;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const applyLink = () => {
    const videoId = youtubeId(link.trim());
    if (!videoId) {
      setLinkError("Paste a YouTube link, e.g. https://www.youtube.com/watch?v=…");
      return;
    }
    onChange({ src: `https://www.youtube.com/watch?v=${videoId}`, title: value?.title ?? "", poster: null, width: null, height: null, mediaId: null });
    setLink("");
    setLinkError(null);
    setLinkMode(false);
  };

  const youtube = value ? youtubeId(value.src) : null;

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex gap-3 rounded-lg border border-ink-200 bg-card p-2.5">
          <MediaThumb
            src={value.poster?.src ?? (youtube ? `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` : null)}
            alt={value.title}
            video
            className="size-20 shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate text-xs text-ink-500" title={value.src}>
              {youtube ? "YouTube" : "From media library"} · {youtube ?? value.src.split("/").pop()}
            </p>
            <div>
              <label htmlFor={titleId} className="sr-only">
                Video title
              </label>
              <Input
                id={titleId}
                value={value.title}
                aria-invalid={invalid || undefined}
                placeholder="Title: what the video shows"
                onChange={(event) => onChange({ ...value, title: event.target.value })}
                className="h-8 text-[13px]"
              />
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
                Replace
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onChange(null)} aria-label="Remove video">
                <Trash2 aria-hidden="true" /> Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)} aria-invalid={invalid || undefined}>
            <Film aria-hidden="true" /> Choose video
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLinkMode((v) => !v)} aria-expanded={linkMode}>
            <Link2 aria-hidden="true" /> Use a YouTube link
          </Button>
        </div>
      )}

      {linkMode && !value ? (
        <div className="space-y-1.5">
          <div className="flex gap-2">
            <Input
              type="url"
              value={link}
              placeholder="https://www.youtube.com/watch?v=…"
              aria-label="YouTube link"
              aria-invalid={Boolean(linkError) || undefined}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyLink();
                }
              }}
              className="h-8 text-[13px]"
            />
            <Button size="sm" onClick={applyLink}>
              Use
            </Button>
          </div>
          {linkError ? (
            <p className="text-[13px] text-danger-600" role="alert">
              {linkError}
            </p>
          ) : (
            <p className="text-xs text-ink-500">Plays from YouTube only after a click, so it costs the page nothing until then.</p>
          )}
        </div>
      ) : null}

      <MediaPicker
        open={pickerOpen}
        accept="video"
        onClose={() => setPickerOpen(false)}
        onSelect={([item]) => {
          if (!item) return;
          const picked = mediaToVideoRef(item);
          onChange(item.alt ? picked : { ...picked, title: value?.title || picked.title });
        }}
      />
    </div>
  );
}
