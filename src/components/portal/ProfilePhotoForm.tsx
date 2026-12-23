"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { removePortalPhotoAction, uploadPortalPhotoAction } from "@/app/portal/(app)/profile/actions";
import { Button } from "@/components/ui/Button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { PROFILE_PHOTO_TYPES } from "@/config/portal";
import { useToast } from "@/hooks/useToast";
import { shrinkImage } from "@/lib/image-shrink";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/types/actions";
import type { ProfilePhotoFormProps } from "@/types/portal";

/** Their photo, with a button to pick a new one (it saves at once) and one to take it away. */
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
    <div className="flex flex-wrap items-center gap-5" aria-busy={pending || undefined}>
      <UserAvatar name={name} photo={photo} className="size-20 text-2xl" />
      <div className="grid gap-2">
        <div className="flex flex-wrap gap-2">
          <label className={cn(buttonClasses("secondary", "sm"), "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-500", pending && "pointer-events-none opacity-60")}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Camera aria-hidden="true" />}
            {photo ? "Change photo" : "Add a photo"}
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
          {photo ? (
            <Button variant="ghost" size="sm" disabled={pending} onClick={remove}>
              <Trash2 aria-hidden="true" /> Remove
            </Button>
          ) : null}
        </div>
        <p id={`${id}-hint`} className="text-xs text-ink-500">
          JPG, PNG or WebP, cropped to a square. It shows in your portal and to our team.
        </p>
        {error ? (
          <p className="text-[13px] text-danger-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
