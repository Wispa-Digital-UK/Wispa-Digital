"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseDirection, parseFlag, parseId } from "@/lib/validations/actions";
import { teamMemberSchema } from "@/lib/validations/content";
import { createTeamMember, deleteTeamMember, moveTeamMember, setTeamMemberPublished, updateTeamMember } from "@/services/team";
import type { ActionResult, ActionState } from "@/types/actions";
import type { MoveDirection } from "@/types/common";

export async function createTeamMemberAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createTeamMember(actor, teamMemberSchema.parse(formObject(formData)));
    revalidateEntity("team");
    redirect("/admin/team");
  });
}

export async function updateTeamMemberAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateTeamMember(actor, parseId(id), teamMemberSchema.parse(formObject(formData)));
    revalidateEntity("team");
    return { ok: true, message: "Team member saved. The site is updated." };
  });
}

export async function deleteTeamMemberAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteTeamMember(actor, parseId(id));
    revalidateEntity("team");
    revalidateEntity("posts");
    return { ok: true };
  });
}

export async function setTeamMemberPublishedAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setTeamMemberPublished(actor, parseId(id), parseFlag(value));
    revalidateEntity("team");
    return { ok: true };
  });
}

export async function moveTeamMemberAction(id: string, direction: MoveDirection): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveTeamMember(actor, parseId(id), parseDirection(direction));
    revalidateEntity("team");
    return { ok: true };
  });
}
