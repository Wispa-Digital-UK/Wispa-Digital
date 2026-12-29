"use server";

import { z } from "zod";
import { atsStages } from "@/config/ats";
import { TOTAL_POINTS } from "@/config/scoring";
import { formObject, runAction } from "@/lib/actions";
import { suggestionText } from "@/lib/cv-match";
import { assertCan } from "@/lib/permissions";
import { screenSoon } from "@/lib/screen-soon";
import { requireAdmin } from "@/lib/session";
import { plural } from "@/lib/text";
import { parseId } from "@/lib/validations/actions";
import { applicantIdsSchema } from "@/lib/validations/hiring";
import { decisionReasonSchema, factsSchema } from "@/lib/validations/scoring";
import { screeningOverrideSchema } from "@/lib/validations/screening";
import { bulkSetApplicationStatus } from "@/services/applicants";
import { correctFacts, isCvChecked, recheckCv, setScreeningAllowed, setScreeningOverride } from "@/services/cv-match";
import { runScreening } from "@/services/cv-screening";
import { cancelWaiting, recheckJob } from "@/services/filtered-candidates";
import type { ActionResult, ActionState } from "@/types/actions";

/** How long "Check now" works before it answers; the schedule does the rest. */
const CHECK_NOW_MS = 40_000;

/** Shortlists or waitlists new applicants. Anyone already past New keeps their stage. */
export async function sortNewAction(ids: unknown, to: unknown, reason?: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const stage = z.enum(["shortlisted", "waitlist"]).parse(to);
    const moved = await bulkSetApplicationStatus(actor, applicantIdsSchema.parse(ids), stage, { from: "new", reason: decisionReasonSchema.optional().parse(reason) });
    return { ok: true, message: moved ? `Moved ${plural(moved, "candidate")} to ${atsStages[stage].label}.` : "They had already moved on from New." };
  });
}

/** Saves what HR read in the CV themselves; the score follows at once. */
export async function correctFactsAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const { total, suggestion } = await correctFacts(await requireAdmin(), parseId(id), factsSchema.parse(formObject(formData)));
    return { ok: true, message: `Saved. ${suggestionText(suggestion)} (${total} of ${TOTAL_POINTS}).` };
  });
}

export async function setOverrideAction(id: string, override: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const parsed = screeningOverrideSchema.parse(override);
    await setScreeningOverride(actor, parseId(id), parsed);
    return { ok: true, message: parsed === "include" ? "Added to the Accept tab." : parsed === "exclude" ? "Kept off the Accept tab. They stay in Applicants." : "The score decides again." };
  });
}

export async function setAllowedAction(id: string, allowed: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const parsed = z.boolean().parse(allowed);
    const screening = await setScreeningAllowed(actor, parseId(id), parsed);
    if (!parsed) return { ok: true, message: "Stopped, and the results are deleted." };
    if (!screening) return { ok: true, message: "Allowed. Approve this job’s scoring setup to get a score." };
    screenSoon();
    return { ok: true, message: "Allowed. The score will appear shortly." };
  });
}

/** For a page waiting for a score: whether it is in. `restart` also starts on the queue, in case nothing has. */
export async function cvCheckedAction(id: string, restart: unknown): Promise<boolean> {
  const checked = await isCvChecked(await requireAdmin(), parseId(id));
  if (!checked && z.boolean().parse(restart)) screenSoon();
  return checked;
}

export async function recheckCvAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await recheckCv(actor, parseId(id));
    screenSoon();
    return { ok: true, message: "In the queue. The current result stays until the new one is in." };
  });
}

export async function recheckJobAction(jobId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const queued = await recheckJob(actor, parseId(jobId));
    if (queued) screenSoon();
    return { ok: true, message: queued ? `${plural(queued, "CV")} in the queue.` : "Nothing needs checking again." };
  });
}

export async function cancelWaitingAction(jobId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const cancelled = await cancelWaiting(actor, parseId(jobId));
    return { ok: true, message: cancelled ? `Took ${plural(cancelled, "CV")} out of the queue.` : "Nothing was waiting any more." };
  });
}

/** Runs the background worker once, for whoever doesn't want to wait for the schedule. */
export async function checkNowAction(): Promise<ActionResult> {
  return runAction(async () => {
    assertCan(await requireAdmin(), "jobs:edit");
    const run = await runScreening(CHECK_NOW_MS);
    if (run.problem) return { ok: false, message: run.problem };
    if (run.busy) return { ok: true, message: "CVs are being checked right now. Look again in a minute." };
    const parts = [run.saved ? `${plural(run.saved, "result")} in` : null, run.review ? `${run.review} for you to read` : null].filter(Boolean);
    return { ok: true, message: parts.length ? `${parts.join(", ")}.` : "Nothing new yet." };
  });
}
