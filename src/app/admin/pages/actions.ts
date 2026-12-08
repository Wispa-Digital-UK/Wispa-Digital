"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isPageKey, type PageKey } from "@/config/pages";
import { runAction } from "@/lib/actions";
import { revalidatePage } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { json } from "@/lib/validations/common";
import { resetPageContent, updatePageContent } from "@/services/page-content";
import type { ActionResult, ActionState } from "@/types/actions";

const pageKeySchema = z.string().refine(isPageKey, "Unknown page").transform((key) => key as PageKey);
const contentSchema = json(z.record(z.string(), z.unknown()));

export async function updatePageContentAction(key: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const pageKey = pageKeySchema.parse(key);
    // The service validates the document against the page's own field spec.
    await updatePageContent(actor, pageKey, contentSchema.parse(formData.get("content")));
    revalidatePage(pageKey);
    return { ok: true, message: "Page saved. The site is updated." };
  });
}

export async function resetPageContentAction(key: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const pageKey = pageKeySchema.parse(key);
    await resetPageContent(actor, pageKey);
    revalidatePage(pageKey);
    // A fresh `reset` param remounts the editor with the default copy.
    redirect(`/admin/pages/${pageKey}?reset=${Date.now()}`);
  });
}
