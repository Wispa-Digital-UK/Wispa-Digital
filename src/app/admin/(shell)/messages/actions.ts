"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { projectTabHref } from "@/lib/projects";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { idSchema } from "@/lib/validations/common";
import { staffMessageSchema } from "@/lib/validations/portal";
import { assignThreadSchema } from "@/lib/validations/projects";
import { assignThreadToProject, markStaffThreadRead, replyToClientThread } from "@/services/client-messages";
import type { ActionResult, ActionState } from "@/types/actions";

export async function replyToThreadAction(threadId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = staffMessageSchema.parse(formObject(formData));
    await replyToClientThread(actor, parseId(threadId), input);
    refresh();
    return { ok: true, message: input.internal ? "Note added. The client won't see it." : "Reply sent. The client sees it in their portal." };
  });
}

/** Files an older conversation under one of its client's projects and opens it in that project's Inbox. */
export async function assignThreadAction(threadId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { projectId } = assignThreadSchema.parse(formObject(formData));
    await assignThreadToProject(actor, parseId(threadId), projectId);
    redirect(projectTabHref(projectId, "inbox", { thread: threadId }));
  });
}

/** Called once the conversation has opened in the browser, so a prefetch never marks it read. */
export async function markStaffThreadReadAction(threadId: string): Promise<void> {
  const actor = await requireAdmin();
  // Fired from the browser: a bad id just does nothing.
  const parsed = idSchema.safeParse(threadId);
  if (parsed.success) await markStaffThreadRead(actor, parsed.data);
}
