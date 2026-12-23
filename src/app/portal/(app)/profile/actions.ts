"use server";

import { headers } from "next/headers";
import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { getAuth } from "@/lib/auth";
import { requireClientSession } from "@/lib/portal-auth";
import { takeToken } from "@/lib/rate-limit";
import { emailPreferencesSchema, portalProfileSchema } from "@/lib/validations/portal";
import { changePasswordSchema } from "@/lib/validations/system";
import { changePortalPassword, removePortalPhoto, setPortalPhoto, updateEmailPreferences, updatePortalProfile } from "@/services/portal-account";
import type { ActionResult, ActionState } from "@/types/actions";

/** Name, phone and job title only: whatever else the form sends is dropped by the schema. */
export async function updatePortalProfileAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    await updatePortalProfile(actor, portalProfileSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Profile saved." };
  });
}

/** The email switches. The portal's bell keeps every notification whatever is picked here. */
export async function updateEmailPreferencesAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    await updateEmailPreferences(actor, emailPreferencesSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Email settings saved." };
  });
}

/** A new profile photo, sent from the picker as `photo` (the browser has already shrunk it). */
export async function uploadPortalPhotoAction(formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    if (!takeToken(`portal-photo:${actor.userId}`, 10, 10 * 60_000)) return { ok: false, message: "That was quick. Please wait a minute and try again." };
    const photo = formData.get("photo");
    if (!(photo instanceof File)) return { ok: false, message: "Choose a photo." };
    await setPortalPhoto(actor, photo);
    refresh();
    return { ok: true, message: "Photo saved." };
  });
}

export async function removePortalPhotoAction(): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    await removePortalPhoto(actor);
    refresh();
    return { ok: true, message: "Photo removed." };
  });
}

export async function changePortalPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    // Someone left signed in on a shared device mustn't be able to guess the current password at speed.
    if (!takeToken(`password-change:${actor.userId}`, 5, 15 * 60_000)) return { ok: false, message: "Too many tries. Wait a few minutes and try again." };
    const input = changePasswordSchema.parse(formObject(formData));
    const session = await getAuth().api.getSession({ headers: await headers() });
    await changePortalPassword(actor, input.currentPassword, input.newPassword, session?.session.token ?? null);
    return { ok: true, message: "Password changed. Other devices are signed out within a few minutes." };
  });
}
