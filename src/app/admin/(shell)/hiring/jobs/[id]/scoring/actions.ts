"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { screenSoon } from "@/lib/screen-soon";
import { requireAdmin } from "@/lib/session";
import { plural } from "@/lib/text";
import { parseId } from "@/lib/validations/actions";
import { scoringSetupSchema } from "@/lib/validations/scoring";
import { approveScoring, discardScoringDraft, saveScoringDraft, setAutomaticCheck } from "@/services/job-scoring";
import { previewScoring } from "@/services/scoring-preview";
import type { ActionResult } from "@/types/actions";
import type { ScoringPreview } from "@/types/scoring";

const queuedNote = (queued: number) => (queued ? `${plural(queued, "CV")} ${queued === 1 ? "is" : "are"} being rechecked.` : "No CVs are waiting; new ones are scored as they come in.");

export async function saveScoringAction(jobId: string, setup: unknown): Promise<ActionResult> {
  return runAction(async () => {
    await saveScoringDraft(await requireAdmin(), parseId(jobId), scoringSetupSchema.parse(setup));
    return { ok: true, message: "Draft saved. Scores stay as they are until you approve it." };
  });
}

export async function discardScoringAction(jobId: string): Promise<ActionResult> {
  return runAction(async () => {
    await discardScoringDraft(await requireAdmin(), parseId(jobId));
    return { ok: true, message: "Draft discarded." };
  });
}

/** What the setup on the page would suggest. Nothing is saved. */
export async function previewScoringAction(jobId: string, setup: unknown): Promise<ActionResult<ScoringPreview>> {
  return runAction(async () => ({ ok: true, data: await previewScoring(await requireAdmin(), parseId(jobId), scoringSetupSchema.parse(setup)) }));
}

/** Puts the setup in use and scores the job's CVs with it. The Careers form tells applicants about the check, so it updates too. */
export async function approveScoringAction(jobId: string, setup: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const { slug, queued, changed, checking } = await approveScoring(await requireAdmin(), parseId(jobId), scoringSetupSchema.parse(setup));
    revalidateEntity("jobs", [slug]);
    if (queued) screenSoon();
    if (!changed) return { ok: true, message: "This setup is already in use." };
    return { ok: true, message: `Saved. ${checking ? queuedNote(queued) : "Switch the check on to score CVs with it."}` };
  });
}

export async function setCheckAction(jobId: string, enabled: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const { slug, queued, checking } = await setAutomaticCheck(await requireAdmin(), parseId(jobId), z.boolean().parse(enabled));
    revalidateEntity("jobs", [slug]);
    if (queued) screenSoon();
    return { ok: true, message: checking ? `Switched on. ${queuedNote(queued)}` : "Switched off. Scores already given stay." };
  });
}
