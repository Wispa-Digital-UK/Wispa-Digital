import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { DRIVE_SCOPE, driveApi, driveConsentUrl, tradeCode } from "@/lib/drive-api";
import { DriveError, hasFault } from "@/lib/drive-error";
import { drivePlace } from "@/lib/drive-place";
import { driveLayout } from "@/lib/drive-names";
import { driveTokenKey, sealToken } from "@/lib/drive-token";
import { env } from "@/lib/env";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { ACCOUNT_COLUMNS, DRIVE_ACCOUNTS_TABLE, DRIVE_FOLDERS_TABLE, hasSpace } from "@/models/drive";
import { logActivity } from "@/services/activity-log";
import { driveReadiness } from "@/services/drive-setup";
import type { AdminActor } from "@/types/auth";
import type { DriveAccountRow, DriveConnectCode } from "@/types/drive";

/* Connecting, changing and disconnecting Google accounts. Only an admin can, and each time is written in the activity log. */

const ENTITY = "drive_backup";

const onlyAdmin = (actor: AdminActor) => {
  if (actor.role !== "admin") throw new PermissionError("Only an admin can change the Google Drive backup.");
};

/** The address Google sends people back to. It has to be on the list in Google's own settings, letter for letter. */
export const driveRedirectUrl = () => new URL("/api/drive/callback", env().BETTER_AUTH_URL).href;

const byId = (id: string) => queryOne<DriveAccountRow>(`select ${ACCOUNT_COLUMNS} from ${DRIVE_ACCOUNTS_TABLE} d where d.id = $1`, [id]);

/** Google's sign-in page, for a new account or to reconnect one. */
export async function startConnecting(actor: AdminActor, state: string, accountId: string | null): Promise<string> {
  onlyAdmin(actor);
  const readiness = await driveReadiness();
  if (!readiness.ok) throw new ConflictError(readiness.message);
  const account = accountId ? await byId(accountId) : null;
  if (accountId && !account) throw new NotFoundError();
  return driveConsentUrl(driveRedirectUrl(), state, account?.email);
}

/**
 * Finishes connecting. Drive is tried out first, by making the two folders, so an account that can't use it is refused
 * here and not weeks later. Returns what to tell the admin.
 */
export async function finishConnecting(actor: AdminActor, code: string, expectedId: string | null): Promise<DriveConnectCode> {
  onlyAdmin(actor);
  const readiness = await driveReadiness();
  const place = drivePlace();
  const key = driveTokenKey();
  if (!readiness.ok || !place || !key) return "not_ready";
  try {
    const tokens = await tradeCode(code, driveRedirectUrl());
    if (!tokens.scope.split(" ").includes(DRIVE_SCOPE)) return "not_allowed";
    if (!tokens.refreshToken) return "no_lasting";
    const api = driveApi(tokens.accessToken);
    const about = await api.about();
    const [expected, known] = await Promise.all([
      expectedId ? byId(expectedId) : null,
      queryOne<DriveAccountRow>(`select ${ACCOUNT_COLUMNS} from ${DRIVE_ACCOUNTS_TABLE} d where d.google_id = $1`, [about.googleId]),
    ]);
    if (expected && expected.google_id !== about.googleId) return "other_account";

    const layout = driveLayout([], [], place);
    const [rootId, exportsId] = await api.newIds(2);
    const folders = known ? [] : [{ key: "root", id: rootId }, { key: "exports", id: exportsId }];
    for (const folder of folders) await api.createFolder({ id: folder.id, name: layout.nameOf(folder.key), parent: null });

    const first = await transaction(async (client) => {
      const row = await queryOne<{ id: string; status: string }>(
        `insert into ${DRIVE_ACCOUNTS_TABLE} (google_id, email, status, token, space_limit, space_used, space_checked_at, connected_by)
         values ($1, $2, case when $7 and not exists (select 1 from ${DRIVE_ACCOUNTS_TABLE} where status = 'active') then 'active' else 'old' end, $3, $4, $5, now(), $6)
         on conflict (google_id) do update set email = excluded.email, token = excluded.token, space_limit = excluded.space_limit, space_used = excluded.space_used,
           space_checked_at = now(), connected_by = excluded.connected_by, connected_at = now(), disconnected_at = null,
           status = case when ${DRIVE_ACCOUNTS_TABLE}.status = 'active' then 'active' else excluded.status end
         returning id, status`,
        [about.googleId, about.email, sealToken(key, about.googleId, tokens.refreshToken ?? ""), about.limit, Math.round(about.used), actor.userId, hasSpace(about.used, about.limit)],
        client,
      );
      for (const folder of folders) {
        await query(`insert into ${DRIVE_FOLDERS_TABLE} (account_id, key, drive_id, name, ready) values ($1, $2, $3, $4, true)`, [row?.id, folder.key, folder.id, layout.nameOf(folder.key)], client);
      }
      await logActivity(client, actor, { action: known ? "update" : "create", entityType: ENTITY, entityId: row?.id, summary: `${known ? "Reconnected" : "Connected"} the Google account ${about.email} for the hiring backup` });
      return row?.status === "active";
    });
    return known ? "reconnected" : first ? "connected" : "added";
  } catch (error) {
    if (!(error instanceof DriveError)) throw error;
    console.error("[drive] connecting didn't work", { reason: error.reason });
    if (hasFault(error, "setup")) return "setup";
    if (hasFault(error, "full")) return "full";
    if (hasFault(error, "busy")) return "busy";
    // Google said no to the plainest thing there is, making a folder.
    return hasFault(error, "signed_out") ? "expired" : "blocked";
  }
}

/** Sends new CVs to this account from now on. */
export async function makeActive(actor: AdminActor, id: string): Promise<string> {
  onlyAdmin(actor);
  return transaction(async (client) => {
    const row = await queryOne<DriveAccountRow>(`select ${ACCOUNT_COLUMNS} from ${DRIVE_ACCOUNTS_TABLE} d where d.id = $1 for update`, [id], client);
    if (!row) throw new NotFoundError();
    if (!row.token) throw new ConflictError("Reconnect this account first.");
    if (!hasSpace(row.space_used, row.space_limit)) throw new ConflictError("This account is full. Free some space in it, or use another one.");
    await query(`update ${DRIVE_ACCOUNTS_TABLE} set status = 'old' where status = 'active' and id <> $1`, [id], client);
    await query(`update ${DRIVE_ACCOUNTS_TABLE} set status = 'active' where id = $1`, [id], client);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Made ${row.email} the active account for the hiring backup` });
    return row.email;
  });
}

/** Forgets our way into an account. Its files stay in Drive, and so does what we know of them, for when it is reconnected. */
export async function disconnectAccount(actor: AdminActor, id: string): Promise<string> {
  onlyAdmin(actor);
  return transaction(async (client) => {
    const row = await queryOne<{ email: string }>(
      `update ${DRIVE_ACCOUNTS_TABLE} set token = null, disconnected_at = now(), status = case when status = 'active' then 'old' else status end where id = $1 and token is not null returning email`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError("This account isn’t connected.");
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Disconnected ${row.email} from the hiring backup` });
    return row.email;
  });
}
