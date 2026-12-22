"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { getAuth } from "@/lib/auth";
import { takeToken } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/session";
import { changePasswordSchema } from "@/lib/validations/system";
import { changeOwnPassword } from "@/services/admin-users";
import { searchRecords } from "@/services/search";
import type { ActionResult, ActionState } from "@/types/actions";
import type { SearchResult } from "@/types/services";

export async function signOutAction(): Promise<void> {
  await getAuth()
    .api.signOut({ headers: await headers() })
    .catch((error: unknown) => console.error("[auth] sign-out failed", error));
  redirect("/login?signedOut=1");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    if (!takeToken(`password-change:${actor.userId}`, 5, 15 * 60_000)) return { ok: false, message: "Too many tries. Wait a few minutes and try again." };
    const input = changePasswordSchema.parse(formObject(formData));
    const session = await getAuth().api.getSession({ headers: await headers() });
    await changeOwnPassword(actor, input.currentPassword, input.newPassword, session?.session.token ?? null);
    return { ok: true, message: "Password changed. Other devices are signed out within a few minutes." };
  });
}

/** Records matching the top bar's search, limited to what the actor may open. */
export async function searchRecordsAction(term: string): Promise<SearchResult[]> {
  const actor = await requireAdmin();
  const clean = typeof term === "string" ? term.trim().slice(0, 80) : "";
  return clean.length < 2 ? [] : searchRecords(actor, clean);
}
