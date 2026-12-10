"use server";

import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { applicationNoteSchema, applicationRatingSchema, applicationStatusSchema } from "@/lib/validations/inbox";
import {
  addApplicationNote,
  deleteApplication,
  deleteApplicationNote,
  setApplicationRating,
  setApplicationStatus,
} from "@/services/careers";
import type { ActionResult, ActionState } from "@/types/actions";

// Applications are private: no public paths to revalidate.

export async function setApplicationStatusAction(id: string, status: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setApplicationStatus(actor, parseId(id), applicationStatusSchema.parse(status));
    return { ok: true };
  });
}

export async function setApplicationRatingAction(id: string, rating: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setApplicationRating(actor, parseId(id), applicationRatingSchema.parse(rating));
    return { ok: true };
  });
}

export async function addApplicationNoteAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { body } = applicationNoteSchema.parse({ body: formData.get("body") });
    await addApplicationNote(actor, parseId(id), body);
    return { ok: true, message: "Note added." };
  });
}

export async function deleteApplicationNoteAction(noteId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteApplicationNote(actor, parseId(noteId));
    return { ok: true };
  });
}

export async function deleteApplicationAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteApplication(actor, parseId(id));
    return { ok: true };
  });
}
