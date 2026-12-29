"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { jobStatusChanges } from "@/config/hiring";
import { formObject, runAction } from "@/lib/actions";
import { jobEditHref } from "@/lib/hiring-links";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseId, parsePosition } from "@/lib/validations/actions";
import { jobIntentSchema, jobOpeningSchema, jobStatusChangeSchema } from "@/lib/validations/hiring";
import { screenSoon } from "@/lib/screen-soon";
import { askJobApproval, approveJob } from "@/services/job-approval";
import { createJob, deleteJob, duplicateJob, moveJob, setJobStatus, updateJob } from "@/services/careers";
import type { ActionResult, ActionState } from "@/types/actions";

/** Saves a new job as a draft, or publishes it when "Publish job" was pressed; then opens it. */
export async function createJobAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const publish = jobIntentSchema.parse(formData.get("intent")) === "publish";
    const job = await createJob(actor, jobOpeningSchema.parse(formObject(formData)), publish);
    if (publish) revalidateEntity("jobs", [job.slug]);
    redirect(`${jobEditHref(job.id)}?saved=created`);
  });
}

export async function updateJobAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const publish = jobIntentSchema.parse(formData.get("intent")) === "publish";
    const { job, previousSlug, publicChanged } = await updateJob(actor, parseId(id), jobOpeningSchema.parse(formObject(formData)), publish);
    revalidateEntity("jobs", [job.slug, previousSlug]);
    // The header shows the status, which "Publish" changes.
    refresh();
    if (job.status === "open" && publish) return { ok: true, message: jobStatusChanges.publish.done };
    if (job.status === "draft") return { ok: true, message: "Draft saved. It goes on the Careers page when you publish it." };
    if (job.status === "open") return { ok: true, message: publicChanged ? "Saved. The Careers page is updated." : "Saved." };
    return { ok: true, message: `Saved. It stays off the Careers page while it’s ${job.status}.` };
  });
}

export async function setJobStatusAction(id: string, change: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const parsed = jobStatusChangeSchema.parse(change);
    const { slug } = await setJobStatus(actor, parseId(id), parsed);
    revalidateEntity("jobs", [slug]);
    // The CVs that waited while it was paused are checked now.
    if (parsed === "reopen") screenSoon();
    return { ok: true, message: jobStatusChanges[parsed].done };
  });
}

export async function askJobApprovalAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const manager = await askJobApproval(actor, parseId(id));
    return { ok: true, message: `${manager} has been asked.` };
  });
}

export async function approveJobAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await approveJob(actor, parseId(id));
    return { ok: true, message: "Job approved. It can be published now." };
  });
}

/** Copies a job as a draft and opens the copy. */
export async function duplicateJobAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const copyId = await duplicateJob(actor, parseId(id));
    redirect(`${jobEditHref(copyId)}?saved=duplicated`);
  });
}

export async function deleteJobAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await deleteJob(actor, parseId(id));
    revalidateEntity("jobs", [slug]);
    return { ok: true, message: "Job deleted." };
  });
}

export async function moveJobAction(id: string, position: number): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveJob(actor, parseId(id), parsePosition(position));
    revalidateEntity("jobs");
    return { ok: true };
  });
}
