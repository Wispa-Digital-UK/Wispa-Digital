"use server";

import { formObject, runAction } from "@/lib/actions";
import { revalidateSettings } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { seoSettingsSchema } from "@/lib/validations/system";
import { updateSeoSettings } from "@/services/seo";
import type { ActionResult, ActionState } from "@/types/actions";

export async function updateSeoSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateSeoSettings(actor, seoSettingsSchema.parse(formObject(formData)));
    revalidateSettings();
    return { ok: true, message: "SEO saved. Every page, robots.txt and the sitemap are updated." };
  });
}
