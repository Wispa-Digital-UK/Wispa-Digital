"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseDirection, parseFlag, parseId } from "@/lib/validations/actions";
import { serviceSchema } from "@/lib/validations/content";
import { createService, deleteService, moveService, setServicePublished, updateService } from "@/services/service-catalog";
import type { ActionResult, ActionState } from "@/types/actions";
import type { MoveDirection } from "@/types/common";

export async function createServiceAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const service = await createService(actor, serviceSchema.parse(formObject(formData)));
    revalidateEntity("services", [service.slug]);
    redirect(`/admin/services/${service.id}?saved=created`);
  });
}

export async function updateServiceAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { service, previousSlug } = await updateService(actor, parseId(id), serviceSchema.parse(formObject(formData)));
    revalidateEntity("services", [service.slug, previousSlug]);
    return { ok: true, message: "Service saved. The site is updated." };
  });
}

export async function deleteServiceAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await deleteService(actor, parseId(id));
    revalidateEntity("services", [slug]);
    return { ok: true };
  });
}

export async function setServicePublishedAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { slug } = await setServicePublished(actor, parseId(id), parseFlag(value));
    revalidateEntity("services", [slug]);
    return { ok: true };
  });
}

export async function moveServiceAction(id: string, direction: MoveDirection): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveService(actor, parseId(id), parseDirection(direction));
    revalidateEntity("services");
    return { ok: true };
  });
}
