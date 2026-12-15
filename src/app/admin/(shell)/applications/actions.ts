"use server";

import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { applicationNoteSchema, applicationRatingSchema, applicationStatusSchema } from "@/lib/validations/inbox";
import {
  addApplicationNote,
  deleteApplication,
  deleteApplicationNote,
  getApplication,
  getApplicationCvUrl,
  listApplicationNotes,
  setApplicationRating,
  setApplicationStatus,
} from "@/services/careers";
import type { ActionResult, ActionState } from "@/types/actions";
import type { ApplicantRecord } from "@/types/admin";

// Applications are private: no public paths to revalidate.

/**
 * The applicant drawer's data: read when the drawer opens, so opening one never re-renders the board.
 * Null when the application is gone. The CV link is signed here and expires, so it is never cached.
 */
export async function loadApplicantAction(id: string): Promise<ApplicantRecord | null> {
  const actor = await requireAdmin();
  const applicationId = parseId(id);
  const [application, notes] = await Promise.all([getApplication(actor, applicationId), listApplicationNotes(actor, applicationId)]);
  if (!application) return null;
  const cvUrl = await getApplicationCvUrl(actor, application).catch(() => null);
  return { application, notes, cvUrl };
}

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
