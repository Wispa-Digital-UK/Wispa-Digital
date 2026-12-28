"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions";
import { assertCan } from "@/lib/permissions";
import { screenSoon } from "@/lib/screen-soon";
import { requireAdmin } from "@/lib/session";
import { plural } from "@/lib/text";
import { parseId } from "@/lib/validations/actions";
import { applicantIdsSchema } from "@/lib/validations/hiring";
import { screeningOverrideSchema } from "@/lib/validations/screening";
import { bulkSetApplicationStatus } from "@/services/applicants";
import { isCvChecked, recheckCv, setScreeningAllowed, setScreeningOverride } from "@/services/cv-match";
import { runScreening } from "@/services/cv-screening";
import { cancelWaiting, recheckJob } from "@/services/filtered-candidates";
import type { ActionResult } from "@/types/actions";

/** How long "Check now" works before it answers; the schedule does the rest. */
const CHECK_NOW_MS = 40_000;

/** Shortlists new applicants. Anyone already past New keeps their stage. */
export async function shortlistAction(ids: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const moved = await bulkSetApplicationStatus(actor, applicantIdsSchema.parse(ids), "shortlisted", "new");
    return { ok: true, message: moved ? `Shortlisted ${plural(moved, "candidate")}.` : "They had already moved on from New." };
  });
}

export async function setOverrideAction(id: string, override: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const parsed = screeningOverrideSchema.parse(override);
    await setScreeningOverride(actor, parseId(id), parsed);
    return { ok: true, message: parsed === "include" ? "Added to Recommended." : parsed === "exclude" ? "Kept out of Recommended. They stay in Applicants." : "The CV match decides again." };
  });
}

export async function setAllowedAction(id: string, allowed: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const parsed = z.boolean().parse(allowed);
    const screening = await setScreeningAllowed(actor, parseId(id), parsed);
    if (!parsed) return { ok: true, message: "Stopped, and the results are deleted." };
    if (!screening) return { ok: true, message: "Allowed. Turn on CV screening for this job to get a score." };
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
