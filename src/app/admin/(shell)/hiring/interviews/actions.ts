"use server";

import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import {
  cancelInterviewSchema,
  confirmationSchema,
  conflictCheckSchema,
  feedbackSchema,
  interviewNotesSchema,
  interviewSchema,
  interviewSlotsSchema,
  rescheduleSchema,
} from "@/lib/validations/hiring";
import {
  cancelInterview,
  checkInterviewConflicts,
  completeInterview,
  deleteInterview,
  listInterviewSlots,
  markNoShow,
  rescheduleInterview,
  resendInterviewEmail,
  scheduleInterview,
  setInterviewConfirmation,
  setInterviewNotes,
  submitFeedback,
} from "@/services/interviews";
import type { ActionResult, ActionState } from "@/types/actions";
import type { InterviewSlot } from "@/types/hiring";
import type { InterviewConflict } from "@/types/models/hiring";

/** What happened to the candidate's email, in words, after a change that can send one. */
function emailNote(emailed: boolean | null): string {
  if (emailed === null) return "";
  return emailed ? " The candidate has been emailed." : " The email to the candidate didn’t go: send it again from the interview.";
}

/** Who else is busy then, for the wizard's warning. */
export async function checkConflictsAction(input: unknown): Promise<ActionResult<InterviewConflict[]>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, data: await checkInterviewConflicts(actor, conflictCheckSchema.parse(input)) };
  });
}

/** One day's times, free and booked, for the slot pickers. */
export async function interviewSlotsAction(input: unknown): Promise<ActionResult<InterviewSlot[]>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, data: await listInterviewSlots(actor, interviewSlotsSchema.parse(input)) };
  });
}

/** Books the interview from the wizard and returns its id. Interviewers come as repeated `participantIds` fields. */
export async function scheduleInterviewAction(applicationId: string, _state: ActionState<string>, formData: FormData): Promise<ActionResult<string>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = interviewSchema.parse({ ...formObject(formData), participantIds: formData.getAll("participantIds") });
    const { id, emailed } = await scheduleInterview(actor, parseId(applicationId), input);
    return { ok: true, message: `Interview booked.${emailNote(emailed)}`, data: id };
  });
}

export async function rescheduleInterviewAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const emailed = await rescheduleInterview(actor, parseId(id), rescheduleSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: `Interview moved.${emailNote(emailed)}` };
  });
}

export async function cancelInterviewAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { reason, notify } = cancelInterviewSchema.parse(formObject(formData));
    const emailed = await cancelInterview(actor, parseId(id), reason, notify);
    refresh();
    return { ok: true, message: `Interview cancelled.${emailNote(emailed)}` };
  });
}

export async function completeInterviewAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await completeInterview(actor, parseId(id));
    return { ok: true, message: "Marked as done. Interviewers still to give feedback have been asked." };
  });
}

export async function markNoShowAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await markNoShow(actor, parseId(id));
    return { ok: true, message: "Marked as a no show. You can book the round again." };
  });
}

export async function setInterviewNotesAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { notes } = interviewNotesSchema.parse(formObject(formData));
    await setInterviewNotes(actor, parseId(id), notes);
    refresh();
    return { ok: true, message: "Notes saved." };
  });
}

export async function setInterviewConfirmationAction(id: string, status: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setInterviewConfirmation(actor, parseId(id), confirmationSchema.parse(status));
    return { ok: true, message: "Saved." };
  });
}

export async function resendInterviewEmailAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const sent = await resendInterviewEmail(actor, parseId(id));
    return sent ? { ok: true, message: "Invitation sent again." } : { ok: false, message: "The email didn’t go. Check the address, then try again." };
  });
}

export async function submitFeedbackAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await submitFeedback(actor, parseId(id), feedbackSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Feedback saved. Thank you." };
  });
}

export async function deleteInterviewAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteInterview(actor, parseId(id));
    return { ok: true, message: "Interview deleted." };
  });
}
