"use server";

import { refresh } from "next/cache";
import { PORTAL_UPLOAD_LIMIT } from "@/config/portal";
import { formObject, runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { takeToken } from "@/lib/rate-limit";
import { parseId } from "@/lib/validations/actions";
import { portalShareSchema, shareUploadSchema } from "@/lib/validations/portal";
import { createPortalShareUpload, removePortalDocument, sharePortalDocument } from "@/services/portal-documents";
import type { ActionResult, ActionState } from "@/types/actions";
import type { SignedUpload } from "@/types/services";

/** Where the browser uploads a file the client wants to share: a one-time URL in their own folder. Type and size are checked first. */
export async function requestShareUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const { filename } = shareUploadSchema.parse(input);
    if (!takeToken(`portal-upload:${actor.userId}`, PORTAL_UPLOAD_LIMIT, 10 * 60_000)) return { ok: false, message: "That was quick. Please wait a minute and try again." };
    return { ok: true, data: await createPortalShareUpload(actor, filename) };
  });
}

/** Shares the uploaded file with the team on the project picked. */
export async function shareFileAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    await sharePortalDocument(actor, portalShareSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "File shared with the team." };
  });
}

/** Takes back a file the signed-in person shared. */
export async function removeSharedFileAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    await removePortalDocument(actor, parseId(id));
    refresh();
    return { ok: true, message: "File removed." };
  });
}
