"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseDirection, parseFlag, parseId } from "@/lib/validations/actions";
import { testimonialSchema } from "@/lib/validations/content";
import { createTestimonial, deleteTestimonial, moveTestimonial, setTestimonialPublished, updateTestimonial } from "@/services/testimonials";
import type { ActionResult, ActionState } from "@/types/actions";
import type { MoveDirection } from "@/types/common";

export async function createTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createTestimonial(actor, testimonialSchema.parse(formObject(formData)));
    revalidateEntity("testimonials");
    redirect("/admin/testimonials");
  });
}

export async function updateTestimonialAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateTestimonial(actor, parseId(id), testimonialSchema.parse(formObject(formData)));
    revalidateEntity("testimonials");
    return { ok: true, message: "Testimonial saved. The site is updated." };
  });
}

export async function deleteTestimonialAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteTestimonial(actor, parseId(id));
    revalidateEntity("testimonials");
    return { ok: true };
  });
}

export async function setTestimonialPublishedAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setTestimonialPublished(actor, parseId(id), parseFlag(value));
    revalidateEntity("testimonials");
    return { ok: true };
  });
}

export async function moveTestimonialAction(id: string, direction: MoveDirection): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveTestimonial(actor, parseId(id), parseDirection(direction));
    revalidateEntity("testimonials");
    return { ok: true };
  });
}
