"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { deleteApplication, setApplicationStatus } from "@/services/careers";
import type { ActionResult } from "@/types/actions";

// Applications are private: no public paths to revalidate.

export async function setApplicationStatusAction(id: string, status: "new" | "reviewed"): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setApplicationStatus(actor, parseId(id), z.enum(["new", "reviewed"]).parse(status));
    return { ok: true };
  });
}

export async function deleteApplicationAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteApplication(actor, parseId(id));
    return { ok: true };
  });
}
