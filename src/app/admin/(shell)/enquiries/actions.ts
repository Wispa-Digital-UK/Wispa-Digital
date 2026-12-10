"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { deleteEnquiry, setEnquiryStatus } from "@/services/enquiries";
import type { ActionResult } from "@/types/actions";

// Enquiries are private: no public paths to revalidate.

export async function setEnquiryStatusAction(id: string, status: "new" | "handled"): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setEnquiryStatus(actor, parseId(id), z.enum(["new", "handled"]).parse(status));
    return { ok: true };
  });
}

export async function deleteEnquiryAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteEnquiry(actor, parseId(id));
    return { ok: true };
  });
}
