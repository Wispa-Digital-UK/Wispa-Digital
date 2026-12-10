"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseDirection, parseFlag, parseId } from "@/lib/validations/actions";
import { jobOpeningSchema } from "@/lib/validations/content";
import { createJob, deleteJob, moveJob, setJobOpen, updateJob } from "@/services/careers";
import type { ActionResult, ActionState } from "@/types/actions";
import type { MoveDirection } from "@/types/common";

export async function createJobAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const job = await createJob(actor, jobOpeningSchema.parse(formObject(formData)));
    revalidateEntity("jobs", [job.slug]);
    redirect(`/admin/careers/${job.id}?saved=created`);
  });
}

export async function updateJobAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { job, previousSlug } = await updateJob(actor, parseId(id), jobOpeningSchema.parse(formObject(formData)));
    revalidateEntity("jobs", [job.slug, previousSlug]);
    return { ok: true, message: "Job opening saved. The site is updated." };
  });
}

export async function deleteJobAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await deleteJob(actor, parseId(id));
    revalidateEntity("jobs", [slug]);
    return { ok: true };
  });
}

export async function setJobOpenAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await setJobOpen(actor, parseId(id), parseFlag(value));
    revalidateEntity("jobs", [slug]);
    return { ok: true };
  });
}

export async function moveJobAction(id: string, direction: MoveDirection): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveJob(actor, parseId(id), parseDirection(direction));
    revalidateEntity("jobs");
    return { ok: true };
  });
}
