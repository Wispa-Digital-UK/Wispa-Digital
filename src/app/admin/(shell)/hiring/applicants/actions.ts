"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { atsStages } from "@/config/ats";
import { formObject, runAction } from "@/lib/actions";
import { applicantHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { screenSoon } from "@/lib/screen-soon";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import {
  applicantIdsSchema,
  applicationSourceSchema,
  applyAgainSchema,
  candidateEmailKeySchema,
  candidateEmailSchema,
  keepUntilSchema,
  rejectionReasonSchema,
} from "@/lib/validations/hiring";
import { applicationNoteSchema, applicationRatingSchema, applicationStatusSchema, candidateLinksSchema } from "@/lib/validations/inbox";
import { decisionReasonSchema } from "@/lib/validations/scoring";
import { plural } from "@/lib/text";
import {
  addApplicationNote,
  bulkSetApplicationStatus,
  deleteApplicationNote,
  deleteApplications,
  getApplication,
  getApplicationCvPreviewUrl,
  getApplicationCvUrl,
  listApplicationNotes,
  noteWhatsAppMessage,
  reopenApplication,
  setApplicationRating,
  setApplicationSource,
  setApplicationStatus,
  setRejectionReason,
  undoLastMove,
} from "@/services/applicants";
import { getCvMatch, setCandidateLinks } from "@/services/cv-match";
import { draftCandidateEmail, retryApplicantEmail, sendCandidateEmail } from "@/services/candidate-emails";
import { applyAgain, setKeepUntil, suggestForJob } from "@/services/talent-pool";
import type { ActionResult, ActionState } from "@/types/actions";
import type { ApplicantRecord } from "@/types/admin";
import type { CandidateDraft } from "@/types/hiring";

// Applications are private: no public paths to revalidate.

/**
 * The applicant drawer's data: read when the drawer opens, so opening one never re-renders the board.
 * Null when the application is gone. The CV link is signed here and expires, so it is never cached.
 */
export async function loadApplicantAction(id: string): Promise<ApplicantRecord | null> {
  const actor = await requireAdmin();
  const applicationId = parseId(id);
  const [application, notes, match] = await Promise.all([
    getApplication(actor, applicationId),
    listApplicationNotes(actor, applicationId),
    getCvMatch(actor, applicationId),
  ]);
  if (!application) return null;
  const [cvUrl, cvPreviewUrl] = await Promise.all([
    getApplicationCvUrl(actor, application).catch(() => null),
    getApplicationCvPreviewUrl(actor, application).catch(() => null),
  ]);
  return { application, notes, cvUrl, cvPreviewUrl, match, canEdit: can(actor, "applicants:edit"), canDecide: can(actor, "applicants:decide"), canSchedule: can(actor, "interviews:create") };
}

/** Until when someone in the Talent Pool agreed to be kept; empty clears it. */
export async function setKeepUntilAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setKeepUntil(actor, parseId(id), keepUntilSchema.parse(formObject(formData)).keepUntil);
    refresh();
    return { ok: true, message: "Saved." };
  });
}

/** Makes a Talent Pool person's application for another job, and opens it. */
export async function applyAgainAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const created = await applyAgain(actor, parseId(id), applyAgainSchema.parse(formObject(formData)).jobId);
    screenSoon();
    redirect(applicantHref(created));
  });
}

/** Makes an application for the job someone may fit better, and opens it. */
export async function suggestForJobAction(id: string, jobId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const created = await suggestForJob(actor, parseId(id), parseId(jobId));
    screenSoon();
    redirect(applicantHref(created));
  });
}

/** A fresh CV link for the profile's download button; links expire, so each click asks for one. */
export async function applicantCvLinkAction(id: string): Promise<ActionResult<string>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const application = await getApplication(actor, parseId(id));
    const url = application ? await getApplicationCvUrl(actor, application) : null;
    return url ? { ok: true, data: url } : { ok: false, message: "This applicant has no CV." };
  });
}

/** With `from`, only someone still in that stage is moved. No email goes, whatever the stage. */
export async function setApplicationStatusAction(id: string, status: unknown, from?: unknown, reason?: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setApplicationStatus(actor, parseId(id), applicationStatusSchema.parse(status), {
      from: applicationStatusSchema.optional().parse(from),
      reason: decisionReasonSchema.optional().parse(reason),
    });
    return { ok: true };
  });
}

/** Takes back the move just made. `to` is the stage the button offered. */
export async function undoStageAction(id: string, to: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await undoLastMove(actor, parseId(id), applicationStatusSchema.parse(to));
    return { ok: true };
  });
}

export async function bulkSetStatusAction(ids: unknown, status: unknown, reason?: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const to = applicationStatusSchema.parse(status);
    const moved = await bulkSetApplicationStatus(actor, applicantIdsSchema.parse(ids), to, { reason: decisionReasonSchema.optional().parse(reason) });
    return { ok: true, message: moved ? `Moved ${plural(moved, "applicant")} to ${atsStages[to].label}.` : `They were already in ${atsStages[to].label}.` };
  });
}

export async function bulkDeleteAction(ids: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const deleted = await deleteApplications(actor, applicantIdsSchema.parse(ids));
    return { ok: true, message: `Deleted ${plural(deleted, "application")}.` };
  });
}

/** Back to the stage they were in, with why. */
export async function reopenApplicantAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const to = await reopenApplication(actor, parseId(id), rejectionReasonSchema.parse(formObject(formData)).reason);
    refresh();
    return { ok: true, message: `Reopened in ${atsStages[to].label}.` };
  });
}

export async function setRejectionReasonAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { reason } = rejectionReasonSchema.parse(formObject(formData));
    await setRejectionReason(actor, parseId(id), reason);
    refresh();
    return { ok: true, message: "Reason saved. Only the team sees it." };
  });
}

/** Puts their location and links right; a score that counts a GitHub link follows at once. */
export async function setCandidateLinksAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { rescored } = await setCandidateLinks(actor, parseId(id), candidateLinksSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: rescored ? "Saved. The score is updated too." : "Saved." };
  });
}

export async function setApplicationSourceAction(id: string, source: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setApplicationSource(actor, parseId(id), applicationSourceSchema.parse(source));
    return { ok: true };
  });
}

/** Called as a WhatsApp chat opens, so the candidate's history shows who reached out. */
export async function noteWhatsAppAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await noteWhatsAppMessage(actor, parseId(id));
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
    await deleteApplications(actor, [parseId(id)]);
    return { ok: true };
  });
}

// --- Emails to the candidate ---------------------------------------------------------

/** A template filled in for one candidate, for the email dialog to show before anything is sent. */
export async function draftCandidateEmailAction(id: string, key: unknown): Promise<ActionResult<CandidateDraft>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, data: await draftCandidateEmail(actor, parseId(id), candidateEmailKeySchema.parse(key)) };
  });
}

/** Sends the email exactly as HR left it. A rejection needs its approval box ticked. */
export async function sendCandidateEmailAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const sent = await sendCandidateEmail(actor, parseId(id), candidateEmailSchema.parse(formObject(formData)));
    refresh();
    return sent ? { ok: true, message: "Email sent." } : { ok: false, message: "The email didn’t go. It’s in the history with a retry button." };
  });
}

export async function retryCandidateEmailAction(emailId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const sent = await retryApplicantEmail(actor, parseId(emailId));
    return sent ? { ok: true, message: "Sent again." } : { ok: false, message: "It failed again. Check the address, then retry." };
  });
}
