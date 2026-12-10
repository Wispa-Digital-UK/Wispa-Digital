"use server";

import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { createAdminSchema, resetPasswordSchema, updateRoleSchema } from "@/lib/validations/system";
import { createAdmin, removeAdmin, resetAdminPassword, updateAdminRole } from "@/services/admin-users";
import type { ActionResult, ActionState } from "@/types/actions";

// Every service call below asserts the "users:manage" permission (owners only).

export async function createAdminAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const user = await createAdmin(actor, createAdminSchema.parse(formObject(formData)));
    return { ok: true, message: `${user.email} can now sign in. Share the password with them securely.` };
  });
}

export async function updateRoleAction(userId: string, role: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = updateRoleSchema.parse({ userId, role });
    await updateAdminRole(actor, input.userId, input.role);
    return { ok: true, message: "Role updated." };
  });
}

export async function resetPasswordAction(userId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = resetPasswordSchema.parse({ userId, password: formData.get("password") });
    await resetAdminPassword(actor, input.userId, input.password);
    return { ok: true, message: "Password reset. They've been signed out of other devices." };
  });
}

export async function removeAdminAction(userId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await removeAdmin(actor, parseId(userId));
    return { ok: true };
  });
}
