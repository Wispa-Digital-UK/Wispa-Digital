import "server-only";
import { DRIVE_KEYS } from "@/config/drive";
import { queryOne } from "@/lib/db";
import { drivePlace } from "@/lib/drive-place";
import { driveTokenKey } from "@/lib/drive-token";
import { env } from "@/lib/env";
import { DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE, DRIVE_DOCUMENTS_TABLE, DRIVE_FILES_TABLE } from "@/models/drive";
import type { Queryable } from "@/types/db";
import type { DriveReadiness } from "@/types/drive";

/** Whether the database has the backup's tables. The code goes live on its own, before or after them. */
export async function driveTablesExist(client?: Queryable): Promise<boolean> {
  const row = await queryOne<{ there: boolean }>(`select to_regclass('public.${DRIVE_ACCOUNTS_TABLE}') is not null as there`, [], client);
  return row?.there ?? false;
}

/** The same for copies of HR documents, which came later. */
export async function documentsTableExists(client?: Queryable): Promise<boolean> {
  const row = await queryOne<{ there: boolean }>(`select to_regclass('public.${DRIVE_DOCUMENTS_TABLE}') is not null as there`, [], client);
  return row?.there ?? false;
}

/** Every table that has files in Drive written down. */
export const fileTables = (documents: boolean): string[] => [DRIVE_COPIES_TABLE, DRIVE_FILES_TABLE, ...(documents ? [DRIVE_DOCUMENTS_TABLE] : [])];

/** Whether backups can run on this server, and if not, why. Asks Google nothing. */
export async function driveReadiness(): Promise<DriveReadiness> {
  if (!(await driveTablesExist())) return { ok: false, reason: "migration", message: "The backup isn’t switched on yet: the database update for it hasn’t been run." };
  const place = drivePlace();
  if (!place) return { ok: false, reason: "place", message: "Backups run only on the live site. This copy of the portal doesn’t make any." };
  const settings = env();
  const missing = DRIVE_KEYS.filter((name) => !settings[name]?.trim());
  if (missing.length) return { ok: false, reason: "keys", missing, message: `The backup is stopped: ${missing.length === 1 ? "a key is" : "some keys are"} missing on the server (${missing.join(", ")}).` };
  if (!driveTokenKey()) return { ok: false, reason: "token_key", message: "The backup is stopped: the encryption key on the server (DRIVE_TOKEN_KEY) isn’t a valid one." };
  return { ok: true, place };
}
