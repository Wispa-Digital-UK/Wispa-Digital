"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { formObject, runAction } from "@/lib/actions";
import { ConflictError, PermissionError } from "@/lib/errors";
import { requireAdmin } from "@/lib/session";
import { plural } from "@/lib/text";
import { parseId } from "@/lib/validations/actions";
import { folderKindSchema, folderNameSchema } from "@/lib/validations/drive";
import { continueDriveBackup, removeFromDriveNow, runDriveBackup } from "@/services/drive-backup";
import { disconnectAccount, makeActive } from "@/services/drive-connections";
import { markRemovedByHand, removeOwnerless } from "@/services/drive-removal";
import { saveFolderName } from "@/services/drive-status";
import type { ActionResult, ActionState } from "@/types/actions";
import type { FolderKind } from "@/types/drive";

/** How long someone waits for “Back up now”, and how much longer it goes on after that by itself. */
const NOW_MS = 60_000;
const AFTER_MS = 200_000;

export async function backUpNowAction(): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    if (actor.role !== "admin") throw new PermissionError("Only an admin can start the backup.");
    const result = await runDriveBackup("manual", NOW_MS, actor.userId);
    if (result.state === "busy") return { ok: true, message: "A backup is running already. Look again in a few minutes." };
    if (result.state === "off") throw new ConflictError(result.problem ?? "Connect a Google account first.");
    if (result.more) after(() => runDriveBackup("more", AFTER_MS, actor.userId));
    if (!result.ok) throw new ConflictError(result.problem ?? "The backup didn’t work. It is tried again by itself.");
    const copied = result.copied ? `${plural(result.copied, "file")} copied` : "Everything was copied already";
    return { ok: true, message: result.more ? `${copied}. ${result.waiting} more are being copied now.` : `${copied}.` };
  });
}

export async function makeActiveAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, message: `New files now go to ${await makeActive(actor, parseId(id))}.` };
  });
}

export async function disconnectDriveAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, message: `${await disconnectAccount(actor, parseId(id))} is disconnected. Its files stay in Google Drive.` };
  });
}

/** Tries again to remove what is still in Google Drive. */
export async function retryRemovalAction(): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    if (actor.role !== "admin") throw new PermissionError();
    const { done } = await removeFromDriveNow(actor.userId);
    if (!done) throw new ConflictError("Some files are still there. See why next to each one.");
    return { ok: true, message: "Everything is removed from Google Drive." };
  });
}

export async function removedByHandAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    await markRemovedByHand(await requireAdmin(), parseId(id));
    return { ok: true, message: "Taken off the list." };
  });
}

export async function removeOwnerlessAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await removeOwnerless(actor, parseId(id));
    const { done } = await removeFromDriveNow(actor.userId);
    if (!done) throw new ConflictError("It couldn’t be removed yet. It is listed under “Still in Google Drive”.");
    return { ok: true, message: "Removed from Google Drive." };
  });
}

export async function saveFolderNameAction(kind: FolderKind, id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { folder } = folderNameSchema.parse(formObject(formData));
    const name = await saveFolderName(actor, folderKindSchema.parse(kind), parseId(id), folder);
    after(() => continueDriveBackup(60_000).catch(() => console.error("[drive] the folder's new name waits for the next backup")));
    refresh();
    return { ok: true, message: `The folder is called “${name}”.` };
  });
}
