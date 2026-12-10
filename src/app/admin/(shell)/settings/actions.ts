"use server";

import { formObject, runAction } from "@/lib/actions";
import { revalidateSettings } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { siteSettingsSchema } from "@/lib/validations/system";
import { updateSiteSettings } from "@/services/site-settings";
import type { ActionResult, ActionState } from "@/types/actions";

export async function updateSiteSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateSiteSettings(actor, siteSettingsSchema.parse(formObject(formData)));
    revalidateSettings();
    return { ok: true, message: "Settings saved. Every page is updated." };
  });
}
