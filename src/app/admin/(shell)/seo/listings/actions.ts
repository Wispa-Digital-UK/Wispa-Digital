"use server";

import { runAction } from "@/lib/actions";
import { revalidateEntity, revalidatePage, revalidateRedirects } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { seoEntrySchema } from "@/lib/validations/seo";
import { updateSeoEntry } from "@/services/seo-entries";
import type { ActionResult } from "@/types/actions";

/** Saves one row of the bulk editor and refreshes the page or post it belongs to. */
export async function saveSeoEntryAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const result = await updateSeoEntry(actor, seoEntrySchema.parse(input));
    if (result.kind === "page") {
      revalidatePage(result.key);
      return { ok: true, message: "Saved." };
    }
    revalidateEntity("posts", result.slugs);
    if (result.moved) revalidateRedirects();
    return { ok: true, message: result.moved ? "Saved. The old address now redirects to the new one." : "Saved." };
  });
}
