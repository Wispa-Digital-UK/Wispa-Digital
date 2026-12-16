"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { plural } from "@/lib/text";
import { parseActivityId } from "@/lib/validations/actions";
import { clearActivity, deleteActivity } from "@/services/activity-log";
import type { ActionResult } from "@/types/actions";

export async function deleteActivityAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteActivity(actor, parseActivityId(id));
    return { ok: true, message: "Entry removed." };
  });
}

/** Clears the whole log, or only the entries of one type when `entityType` is set. */
export async function clearActivityAction(entityType: string | null): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const removed = await clearActivity(actor, z.string().trim().min(1).max(60).nullable().parse(entityType));
    return { ok: true, message: `Removed ${plural(removed, "entry", "entries")}.` };
  });
}
