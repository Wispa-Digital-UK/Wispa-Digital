"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseDirection, parseFlag, parseId } from "@/lib/validations/actions";
import { technologySchema } from "@/lib/validations/content";
import { createTechnology, deleteTechnology, moveTechnology, setTechnologyPublished, updateTechnology } from "@/services/technologies";
import type { ActionResult, ActionState } from "@/types/actions";
import type { MoveDirection } from "@/types/common";

export async function createTechnologyAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createTechnology(actor, technologySchema.parse(formObject(formData)));
    revalidateEntity("technologies");
    redirect("/admin/technologies");
  });
}

export async function updateTechnologyAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateTechnology(actor, parseId(id), technologySchema.parse(formObject(formData)));
    revalidateEntity("technologies");
    return { ok: true, message: "Technology saved. The site is updated." };
  });
}

export async function deleteTechnologyAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteTechnology(actor, parseId(id));
    revalidateEntity("technologies");
    return { ok: true };
  });
}

export async function setTechnologyPublishedAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setTechnologyPublished(actor, parseId(id), parseFlag(value));
    revalidateEntity("technologies");
    return { ok: true };
  });
}

export async function moveTechnologyAction(id: string, direction: MoveDirection): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveTechnology(actor, parseId(id), parseDirection(direction));
    revalidateEntity("technologies");
    return { ok: true };
  });
}
