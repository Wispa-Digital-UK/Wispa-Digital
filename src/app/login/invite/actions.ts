"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { clientIp, takeToken } from "@/lib/rate-limit";
import { cacheTags } from "@/lib/revalidate";
import { acceptInviteSchema } from "@/lib/validations/system";
import { acceptInvite } from "@/services/admin-users";
import type { ActionResult, ActionState } from "@/types/actions";

/** Sets the new admin's password from their invite link, then sends them to sign in. */
export async function acceptInviteAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const ip = await clientIp();
  if (!takeToken(`invite:${ip}`, 10, 15 * 60_000)) {
    return { ok: false, message: "Too many attempts. Please wait 15 minutes and try again." };
  }
  return runAction(async () => {
    const input = acceptInviteSchema.parse(formObject(formData));
    const { userId, email } = await acceptInvite(input.token, input.password);
    updateTag(cacheTags.adminRole(userId));
    updateTag(cacheTags.teamOptions);
    redirect(`/login?invited=1&email=${encodeURIComponent(email)}`);
  });
}
