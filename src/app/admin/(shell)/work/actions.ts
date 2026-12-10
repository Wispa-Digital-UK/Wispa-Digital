"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseDirection, parseFlag, parseId } from "@/lib/validations/actions";
import { caseStudySchema } from "@/lib/validations/content";
import { createCaseStudy, deleteCaseStudy, moveCaseStudy, setCaseStudyFeatured, setCaseStudyPublished, updateCaseStudy } from "@/services/case-studies";
import type { ActionResult, ActionState } from "@/types/actions";
import type { MoveDirection } from "@/types/common";

export async function createCaseStudyAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const caseStudy = await createCaseStudy(actor, caseStudySchema.parse(formObject(formData)));
    revalidateEntity("caseStudies", [caseStudy.slug]);
    redirect(`/admin/work/${caseStudy.id}?saved=created`);
  });
}

export async function updateCaseStudyAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { caseStudy, previousSlug } = await updateCaseStudy(actor, parseId(id), caseStudySchema.parse(formObject(formData)));
    revalidateEntity("caseStudies", [caseStudy.slug, previousSlug]);
    return { ok: true, message: "Case study saved. The site is updated." };
  });
}

export async function deleteCaseStudyAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await deleteCaseStudy(actor, parseId(id));
    revalidateEntity("caseStudies", [slug]);
    revalidateEntity("testimonials");
    return { ok: true };
  });
}

export async function setCaseStudyPublishedAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await setCaseStudyPublished(actor, parseId(id), parseFlag(value));
    revalidateEntity("caseStudies", [slug]);
    return { ok: true };
  });
}

export async function setCaseStudyFeaturedAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await setCaseStudyFeatured(actor, parseId(id), parseFlag(value));
    revalidateEntity("caseStudies", [slug]);
    return { ok: true };
  });
}

export async function moveCaseStudyAction(id: string, direction: MoveDirection): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveCaseStudy(actor, parseId(id), parseDirection(direction));
    revalidateEntity("caseStudies");
    return { ok: true };
  });
}
