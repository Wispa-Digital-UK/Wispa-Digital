"use server";

import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { finalizeMediaSchema, mediaAltSchema, mediaPosterSchema, mediaQuerySchema, requestUploadSchema } from "@/lib/validations/system";
import { deleteMedia, finalizeMediaUpload, listMedia, requestMediaUpload, updateMediaAlt, updateMediaPoster } from "@/services/media";
import type { ActionResult } from "@/types/actions";
import type { Paginated } from "@/types/content";
import type { MediaItem } from "@/types/models/system";
import type { SignedUpload } from "@/types/services";

// Media isn't rendered by public pages directly (pages store image URLs), so
// these actions don't need to revalidate public paths.

export async function requestUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const data = await requestMediaUpload(actor, requestUploadSchema.parse(input));
    return { ok: true, data };
  });
}

export async function finalizeUploadAction(input: unknown): Promise<ActionResult<MediaItem>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const data = await finalizeMediaUpload(actor, finalizeMediaSchema.parse(input));
    return { ok: true, data };
  });
}

export async function listMediaAction(input: unknown): Promise<ActionResult<Paginated<MediaItem>>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const data = await listMedia(actor, mediaQuerySchema.parse(input));
    return { ok: true, data };
  });
}

export async function updateMediaAltAction(input: unknown): Promise<ActionResult<MediaItem>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { id, alt } = mediaAltSchema.parse(input);
    const data = await updateMediaAlt(actor, id, alt);
    return { ok: true, data, message: "Alt text saved." };
  });
}

export async function updateMediaPosterAction(input: unknown): Promise<ActionResult<MediaItem>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { id, poster } = mediaPosterSchema.parse(input);
    const data = await updateMediaPoster(actor, id, poster);
    return { ok: true, data, message: "Poster saved." };
  });
}

export async function deleteMediaAction(id: unknown, force: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteMedia(actor, idSchema.parse(id), { force: force === true });
    return { ok: true, message: "File deleted." };
  });
}
