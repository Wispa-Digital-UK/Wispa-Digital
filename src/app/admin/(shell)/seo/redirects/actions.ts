"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateRedirects } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseFlag, parseId } from "@/lib/validations/actions";
import { notFoundPathSchema, redirectSchema } from "@/lib/validations/seo";
import { createRedirect, deleteRedirect, dismissNotFound, setRedirectEnabled, updateRedirect } from "@/services/seo-redirects";
import type { ActionResult, ActionState } from "@/types/actions";

export async function createRedirectAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const saved = await createRedirect(actor, redirectSchema.parse(formObject(formData)));
    revalidateRedirects();
    redirect(`/admin/seo/redirects?added=${encodeURIComponent(saved.sourcePath)}`);
  });
}

export async function updateRedirectAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateRedirect(actor, parseId(id), redirectSchema.parse(formObject(formData)));
    revalidateRedirects();
    return { ok: true, message: "Redirect saved. It works straight away." };
  });
}

export async function setRedirectEnabledAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setRedirectEnabled(actor, parseId(id), parseFlag(value));
    revalidateRedirects();
    return { ok: true };
  });
}

export async function deleteRedirectAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteRedirect(actor, parseId(id));
    revalidateRedirects();
    return { ok: true };
  });
}

/** Removes one address from the 404 log, or clears it when `path` is null. */
export async function dismissNotFoundAction(path: string | null): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await dismissNotFound(actor, path === null ? null : notFoundPathSchema.parse(path));
    return { ok: true };
  });
}
