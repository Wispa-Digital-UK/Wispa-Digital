"use client";

import { Camera, ImageIcon, Loader2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { updateMediaPosterAction } from "@/app/admin/(shell)/media/actions";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { uploadMediaFile } from "@/lib/media-upload";
import { captureFrame } from "@/lib/video-frame";
import { mediaToImageRef } from "@/models/system";
import type { VideoPosterEditorProps } from "@/types/admin";
import type { ImageRef } from "@/types/content";

/** A library video with its poster: pause on any frame and use it, or pick an image instead. */
export function VideoPosterEditor({ item, onSaved }: VideoPosterEditorProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = async (poster: ImageRef) => {
    const saved = await updateMediaPosterAction({ id: item.id, poster });
    if (!saved.ok || !saved.data) throw new Error(saved.ok ? "Could not save the poster." : saved.message);
    onSaved(saved.data);
  };

  const run = (task: () => Promise<void>) =>
    startTransition(async () => {
      setError(null);
      try {
        await task();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not save the poster.");
      }
    });

  const captureCurrentFrame = () =>
    run(async () => {
      const player = video.current!;
      player.pause();
      const frame = await captureFrame(player, player.currentTime);
      const name = `${item.filename.replace(/\.[^.]+$/, "")}-poster.jpg`;
      await save(mediaToImageRef(await uploadMediaFile(new File([frame], name, { type: "image/jpeg" }))));
    });

  return (
    <div className="border-b border-line">
      <video
        ref={video}
        src={item.url}
        poster={item.poster?.src}
        crossOrigin="anonymous"
        controls
        playsInline
        preload="metadata"
        className="aspect-video w-full bg-black"
      />
      <div className="space-y-2 p-4 pb-0">
        <p className="text-[13px] font-medium text-ink-800">Poster</p>
        <p className="text-xs text-ink-500">Shown until the video plays. Pause on a frame you like, or choose an image.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={captureCurrentFrame} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Camera aria-hidden="true" />} Use current frame
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPickerOpen(true)} disabled={pending}>
            <ImageIcon aria-hidden="true" /> Choose image
          </Button>
        </div>
        {error ? (
          <p className="text-[13px] text-danger-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Choose a poster image"
        onSelect={([picked]) => {
          if (picked) run(() => save(mediaToImageRef(picked)));
        }}
      />
    </div>
  );
}
