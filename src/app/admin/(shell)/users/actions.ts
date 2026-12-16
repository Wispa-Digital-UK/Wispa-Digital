"use server";

import { updateTag } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { cacheTags } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { adminStatusSchema, inviteAdminSchema, resetPasswordSchema, rolePermissionsSchema, updateRoleSchema } from "@/lib/validations/system";
import {
  inviteAdmin,
  removeAdmin,
  resendInvite,
  resetAdminPassword,
  resetRolePermissions,
  setAdminStatus,
  updateAdminRole,
  updateRolePermissions,
} from "@/services/admin-users";
import type { ActionResult, ActionState } from "@/types/actions";
import type { InviteResult } from "@/types/services";

// Each service call checks the matching "users:*" permission.

const sentMessage = (invite: InviteResult) =>
  invite.emailed ? `Invite emailed to ${invite.email}.` : `Invite ready. Email isn’t set up, so copy the link below and send it to ${invite.email}.`;

export async function inviteAdminAction(_prev: ActionState<InviteResult>, formData: FormData): Promise<ActionResult<InviteResult>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const invite = await inviteAdmin(actor, inviteAdminSchema.parse(formObject(formData)));
    updateTag(cacheTags.adminRole(invite.userId));
    return { ok: true, message: sentMessage(invite), data: invite };
  });
}

export async function resendInviteAction(userId: string): Promise<ActionResult<InviteResult>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const invite = await resendInvite(actor, parseId(userId));
    return { ok: true, message: sentMessage(invite), data: invite };
  });
}

export async function updateRoleAction(userId: string, role: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = updateRoleSchema.parse({ userId, role });
    await updateAdminRole(actor, input.userId, input.role);
    updateTag(cacheTags.adminRole(input.userId));
    return { ok: true, message: "Role updated." };
  });
}

export async function setAdminStatusAction(userId: string, status: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = adminStatusSchema.parse({ userId, status });
    await setAdminStatus(actor, input.userId, input.status);
    updateTag(cacheTags.adminRole(input.userId));
    updateTag(cacheTags.teamOptions);
    return { ok: true, message: input.status === "suspended" ? "Suspended and signed out everywhere." : "They can sign in again." };
  });
}

export async function resetPasswordAction(userId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = resetPasswordSchema.parse({ userId, password: formData.get("password") });
    await resetAdminPassword(actor, input.userId, input.password);
    return { ok: true, message: "Password reset. They’ve been signed out of other devices." };
  });
}

export async function removeAdminAction(userId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = parseId(userId);
    await removeAdmin(actor, id);
    updateTag(cacheTags.adminRole(id));
    updateTag(cacheTags.teamOptions);
    return { ok: true, message: "Removed." };
  });
}

export async function updateRolePermissionsAction(role: string, permissions: string[]): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = rolePermissionsSchema.parse({ role, permissions });
    await updateRolePermissions(actor, input.role, input.permissions);
    updateTag(cacheTags.rolePermissions);
    return { ok: true, message: "Permissions saved. They apply on everyone’s next page load." };
  });
}

export async function resetRolePermissionsAction(role: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = rolePermissionsSchema.pick({ role: true }).parse({ role });
    await resetRolePermissions(actor, input.role);
    updateTag(cacheTags.rolePermissions);
    return { ok: true, message: "Back to the default permissions." };
  });
}
