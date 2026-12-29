"use server";

import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { departmentSchema, emailTemplateKeySchema, emailTemplateSchema, hiringSettingsSchema } from "@/lib/validations/hiring";
import { resetEmailTemplate, saveEmailTemplate } from "@/services/candidate-emails";
import { createDepartment, deleteDepartment, setDepartmentActive, updateDepartment } from "@/services/departments";
import { saveHiringSettings } from "@/services/hiring-settings";
import type { ActionResult, ActionState } from "@/types/actions";

export async function createDepartmentAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = departmentSchema.parse(formObject(formData));
    await createDepartment(actor, input);
    refresh();
    return { ok: true, message: `“${input.name}” added. You can pick it for jobs now.` };
  });
}

/** Renames or recolours a department; the Careers page shows department names, so it is refreshed too. */
export async function updateDepartmentAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateDepartment(actor, parseId(id), departmentSchema.parse(formObject(formData)));
    revalidateEntity("jobs");
    refresh();
    return { ok: true, message: "Department saved." };
  });
}

export async function setDepartmentActiveAction(id: string, active: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setDepartmentActive(actor, parseId(id), active === true);
    return { ok: true, message: active ? "Switched on. It can be picked for jobs again." : "Switched off. Its jobs keep it, but new jobs can’t use it." };
  });
}

export async function deleteDepartmentAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteDepartment(actor, parseId(id));
    return { ok: true, message: "Department deleted." };
  });
}

export async function saveHiringSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await saveHiringSettings(actor, hiringSettingsSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Saved." };
  });
}

/** Saves HR's own wording for a candidate email; misspelt placeholders are refused. */
export async function saveEmailTemplateAction(key: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await saveEmailTemplate(actor, emailTemplateKeySchema.parse(key), emailTemplateSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Email saved. It is used from the next one sent." };
  });
}

export async function resetEmailTemplateAction(key: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await resetEmailTemplate(actor, emailTemplateKeySchema.parse(key));
    return { ok: true, message: "Back to the built-in wording." };
  });
}
