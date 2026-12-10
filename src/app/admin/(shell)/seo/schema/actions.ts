"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { revalidateSchemas } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseFlag, parseId } from "@/lib/validations/actions";
import { seoSchemaFormSchema } from "@/lib/validations/seo";
import { createSchema, deleteSchema, setSchemaEnabled, updateSchema } from "@/services/seo-schemas";
import type { ActionResult, ActionState } from "@/types/actions";

export async function createSchemaAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const saved = await createSchema(actor, seoSchemaFormSchema.parse(formObject(formData)));
    revalidateSchemas();
    redirect(`/admin/seo/schema/${saved.id}?saved=created`);
  });
}

export async function updateSchemaAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateSchema(actor, parseId(id), seoSchemaFormSchema.parse(formObject(formData)));
    revalidateSchemas();
    return { ok: true, message: "Structured data saved. Every page is updated." };
  });
}

export async function setSchemaEnabledAction(id: string, value: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setSchemaEnabled(actor, parseId(id), parseFlag(value));
    revalidateSchemas();
    return { ok: true };
  });
}

export async function deleteSchemaAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteSchema(actor, parseId(id));
    revalidateSchemas();
    return { ok: true };
  });
}
