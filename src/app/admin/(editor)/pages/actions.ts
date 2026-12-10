"use server";

import { isPageKey } from "@/lib/page-builder";
import { runAction } from "@/lib/actions";
import { NotFoundError } from "@/lib/errors";
import { revalidatePage } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { resetPageDocument, savePageDocument } from "@/services/page-builder";
import type { ActionResult } from "@/types/actions";
import type { PageDocument, PageKey } from "@/types/page-builder";

function pageKey(key: string): PageKey {
  if (!isPageKey(key)) throw new NotFoundError("That page doesn't exist.");
  return key;
}

/** Saves the editor's document and publishes it: the public page is rebuilt on its next request. */
export async function savePageAction(key: string, document: unknown): Promise<ActionResult<PageDocument>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const page = pageKey(key);
    const saved = await savePageDocument(actor, page, document);
    revalidatePage(page);
    return { ok: true, message: "Saved and published.", data: saved };
  });
}

/** Back to the template's layout and copy. */
export async function resetPageAction(key: string): Promise<ActionResult<PageDocument>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const page = pageKey(key);
    const document = await resetPageDocument(actor, page);
    revalidatePage(page);
    return { ok: true, message: "Page reset to its default layout.", data: document };
  });
}
