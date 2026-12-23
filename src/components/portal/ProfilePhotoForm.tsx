"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { removePortalPhotoAction, uploadPortalPhotoAction } from "@/app/portal/(app)/profile/actions";
import { Button } from "@/components/ui/Button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { PROFILE_PHOTO_TYPES } from "@/config/portal";
import { useToast } from "@/hooks/useToast";
import { shrinkImage } from "@/lib/image-shrink";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/types/actions";
import type { ProfilePhotoFormProps } from "@/types/portal";

/** Their photo, large and glowing, with a camera button on its corner to pick a new one (it saves at once) and one to take it away. */
export function ProfilePhotoForm({ name, photo }: ProfilePhotoFormProps) {
  const id = useId();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const finish = (result: ActionResult) => {
    setError(result.ok ? null : result.message);
    if (result.ok && result.message) toast(result.message);
  };

  const choose = (file: File | undefined) => {
    if (!file) return;
    if (!(PROFILE_PHOTO_TYPES as readonly string[]).includes(file.type)) {
      setError("Use a JPG, PNG or WebP photo.");
      return;
    }
    startTransition(async () => {
      const data = new FormData();
      data.set("photo", await shrinkImage(file));
      finish(await uploadPortalPhotoAction(data).catch(() => ({ ok: false as const, message: "The photo didn't save. Check your connection and try again." })));
    });
  };

  const remove = () =>
    startTransition(async () => finish(await removePortalPhotoAction().catch(() => ({ ok: false as const, message: "The photo wasn't removed. Please try again." }))));

  return (
    <div className="flex flex-col items-center gap-2.5" aria-busy={pending || undefined}>
      <div className="relative">
        <span className="absolute -inset-3 rounded-full bg-teal-400/25 blur-2xl" aria-hidden="true" />
        <UserAvatar name={name} photo={photo} className={cn("relative size-28 text-3xl ring-4 ring-white/10", pending && "opacity-60")} />
        <label
          className={cn(
            "absolute right-0 bottom-0 grid size-10 cursor-pointer place-items-center rounded-full bg-accent-400 text-on-accent shadow-glow ring-4 ring-[#061118] transition-colors hover:bg-accent-300",
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500",
            pending && "pointer-events-none",
          )}
          title={photo ? "Change photo" : "Add a photo"}
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Camera className="size-4" aria-hidden="true" />}
          <span className="sr-only">{photo ? "Change photo" : "Add a photo"}</span>
          <input
            type="file"
            accept={PROFILE_PHOTO_TYPES.join(",")}
            className="sr-only"
            aria-describedby={`${id}-hint`}
            disabled={pending}
            onChange={(event) => {
              choose(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {photo ? (
        <Button variant="ghost" size="sm" disabled={pending} onClick={remove} className="text-slate-300 hover:bg-white/[0.06] hover:text-white">
          <Trash2 aria-hidden="true" /> Remove photo
        </Button>
      ) : null}
      <p id={`${id}-hint`} className="max-w-44 text-center text-xs leading-5 text-slate-400">
        JPG, PNG or WebP. Your team and ours see it.
      </p>
      {error ? (
        <p className="max-w-52 text-center text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
