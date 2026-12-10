import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { NOT_FOUND_TABLE, REDIRECTS_TABLE, toNotFoundEntry, toRedirect, toRedirectTarget } from "@/models/seo";
import { logActivity } from "@/services/activity-log";
import { listPublicPaths } from "@/services/public-paths";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { NotFoundEntry, NotFoundRow, Redirect, RedirectRow, RedirectTarget } from "@/types/models/seo";
import type { RedirectInput } from "@/types/validations";

const ENTITY = "seo_redirect";
const SOURCE_TAKEN = "There is already a redirect from this address.";

/** Bots probing for WordPress, PHP or config files: not worth a row in the 404 log. */
const PROBE = /\.(php|aspx?|env|git|sql|bak|ini|cgi|ya?ml)(\/|$)|wp-|xmlrpc|\.well-known|cgi-bin/i;

// --- Public lookup ----------------------------------------------------------------

/** Every enabled redirect, keyed by old path. Cached until a redirect is saved. */
async function getRedirectTargets(): Promise<Record<string, RedirectTarget>> {
  "use cache";
  cacheTag(cacheTags.redirects);
  cacheLife("max");
  const rows = await query<Pick<RedirectRow, "id" | "source_path" | "destination" | "status_code">>(
    `select id, source_path, destination, status_code from ${REDIRECTS_TABLE} where is_enabled`,
  );
  return Object.fromEntries(rows.map((row) => [row.source_path, toRedirectTarget(row)]));
}

export async function resolveRedirect(path: string): Promise<RedirectTarget | null> {
  return (await getRedirectTargets())[path] ?? null;
}

export async function recordRedirectHit(id: string): Promise<void> {
  await query(`update ${REDIRECTS_TABLE} set hits = hits + 1, last_hit_at = now() where id = $1`, [id]);
}

/** The log stays small on the free database plan; once full, only addresses already in it are counted. */
const NOT_FOUND_LIMIT = 2000;

/** Counts a visit to an address that doesn't exist. Entries unseen for 90 days are dropped. */
export async function logNotFound(path: string, referrer: string | null): Promise<void> {
  if (path.length > 300 || PROBE.test(path)) return;
  // Anyone can send a referrer, so only web addresses are kept: the admin shows it as a link.
  const from = referrer && /^https?:\/\/\S+$/i.test(referrer) ? referrer.slice(0, 500) : null;
  await query(
    `with seen as (
       update ${NOT_FOUND_TABLE} set hits = hits + 1, last_seen = now(), last_referrer = coalesce($2, last_referrer)
       where path = $1 returning 1
     )
     insert into ${NOT_FOUND_TABLE} (path, last_referrer)
     select $1, $2 where not exists (select 1 from seen) and (select count(*) from ${NOT_FOUND_TABLE}) < ${NOT_FOUND_LIMIT}
     on conflict (path) do nothing`,
    [path, from],
  );
  await query(`delete from ${NOT_FOUND_TABLE} where last_seen < now() - interval '90 days'`);
}

// --- Admin ------------------------------------------------------------------------

export async function listRedirects(actor: AdminActor): Promise<Redirect[]> {
  assertCan(actor, "seo:manage");
  const rows = await query<RedirectRow>(`select * from ${REDIRECTS_TABLE} order by created_at desc`);
  return rows.map(toRedirect);
}

export async function getRedirect(actor: AdminActor, id: string): Promise<Redirect | null> {
  assertCan(actor, "seo:manage");
  const row = await queryOne<RedirectRow>(`select * from ${REDIRECTS_TABLE} where id = $1`, [id]);
  return row ? toRedirect(row) : null;
}

/**
 * A redirect only runs where no page answers, so one from a live address would never fire. A
 * destination that is itself redirected is followed to its end, so visitors take a single hop.
 */
async function checkRedirect(input: RedirectInput, id: string | null): Promise<RedirectInput> {
  if ((await listPublicPaths()).has(input.sourcePath)) {
    throw new ConflictError(`${input.sourcePath} is a live page, so a redirect from it would never run. Unpublish or rename the page first.`);
  }
  const rows = await query<Pick<RedirectRow, "source_path" | "destination">>(
    `select source_path, destination from ${REDIRECTS_TABLE} where is_enabled and id is distinct from $1`,
    [id],
  );
  const next = new Map(rows.map((row) => [row.source_path, row.destination]));
  let destination = input.destination;
  for (let hop = 0; next.has(destination) && hop < 10; hop++) destination = next.get(destination)!;
  if (destination === input.sourcePath) throw new ConflictError("This would send visitors round in a loop back to the old address.");
  return { ...input, destination };
}

export async function createRedirect(actor: AdminActor, input: RedirectInput): Promise<Redirect> {
  assertCan(actor, "seo:manage");
  const checked = await checkRedirect(input, null);
  try {
    return await transaction(async (client) => {
      const row = await queryOne<RedirectRow>(
        `insert into ${REDIRECTS_TABLE} (source_path, destination, status_code, is_enabled, note, created_by)
         values ($1, $2, $3, $4, $5, $6) returning *`,
        [checked.sourcePath, checked.destination, checked.statusCode, checked.isEnabled, checked.note, actor.userId],
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await client.query(`delete from ${NOT_FOUND_TABLE} where path = $1`, [row.source_path]);
      await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Redirected ${row.source_path} to ${row.destination}` });
      return toRedirect(row);
    });
  } catch (error) {
    rethrowUnique(error, "sourcePath", SOURCE_TAKEN);
  }
}

export async function updateRedirect(actor: AdminActor, id: string, input: RedirectInput): Promise<Redirect> {
  assertCan(actor, "seo:manage");
  const checked = await checkRedirect(input, id);
  try {
    return await transaction(async (client) => {
      const row = await queryOne<RedirectRow>(
        `update ${REDIRECTS_TABLE} set source_path = $1, destination = $2, status_code = $3, is_enabled = $4, note = $5
         where id = $6 returning *`,
        [checked.sourcePath, checked.destination, checked.statusCode, checked.isEnabled, checked.note, id],
        client,
      );
      if (!row) throw new NotFoundError();
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated the redirect from ${row.source_path}` });
      return toRedirect(row);
    });
  } catch (error) {
    rethrowUnique(error, "sourcePath", SOURCE_TAKEN);
  }
}

export async function setRedirectEnabled(actor: AdminActor, id: string, enabled: boolean): Promise<void> {
  assertCan(actor, "seo:manage");
  await transaction(async (client) => {
    const row = await queryOne<RedirectRow>(`update ${REDIRECTS_TABLE} set is_enabled = $2 where id = $1 returning *`, [id, enabled], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: enabled ? "publish" : "unpublish",
      entityType: ENTITY,
      entityId: id,
      summary: `${enabled ? "Turned on" : "Turned off"} the redirect from ${row.source_path}`,
    });
  });
}

export async function deleteRedirect(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "seo:manage");
  await transaction(async (client) => {
    const row = await queryOne<RedirectRow>(`delete from ${REDIRECTS_TABLE} where id = $1 returning *`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted the redirect from ${row.source_path}` });
  });
}

/**
 * Called when a published address changes (a post's slug): the old address now redirects to the new
 * one, redirects that pointed at the old address follow it, and any redirect away from the new address
 * goes, since a page answers there now.
 */
export async function recordMove(client: Queryable, actor: AdminActor, from: string, to: string): Promise<void> {
  await client.query(`delete from ${REDIRECTS_TABLE} where source_path = $1`, [to]);
  await client.query(`update ${REDIRECTS_TABLE} set destination = $2 where destination = $1`, [from, to]);
  await client.query(
    `insert into ${REDIRECTS_TABLE} (source_path, destination, status_code, note, created_by)
     values ($1, $2, 308, 'Added automatically when the address changed', $3)
     on conflict (source_path) do update set destination = excluded.destination, is_enabled = true`,
    [from, to, actor.userId],
  );
}

// --- 404 log --------------------------------------------------------------------

export async function listNotFound(actor: AdminActor, limit = 50): Promise<NotFoundEntry[]> {
  assertCan(actor, "seo:manage");
  const rows = await query<NotFoundRow>(`select * from ${NOT_FOUND_TABLE} order by hits desc, last_seen desc limit $1`, [limit]);
  return rows.map(toNotFoundEntry);
}

export async function dismissNotFound(actor: AdminActor, path: string | null): Promise<void> {
  assertCan(actor, "seo:manage");
  if (path) await query(`delete from ${NOT_FOUND_TABLE} where path = $1`, [path]);
  else await query(`delete from ${NOT_FOUND_TABLE}`);
}
