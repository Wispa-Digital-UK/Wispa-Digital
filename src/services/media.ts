import "server-only";
import { randomUUID } from "node:crypto";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { createSignedUpload, mediaBucket, objectExists, publicUrl, removeObjects } from "@/lib/storage";
import { MEDIA_TABLE, toMediaItem } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { MediaItem, MediaRow } from "@/types/models/system";
import type { DeleteMediaOptions, MediaQuery, SignedUpload } from "@/types/services";
import type { FinalizeMediaInput, RequestUploadInput } from "@/types/validations";

const ENTITY = "media";
export const MEDIA_PAGE_SIZE = 36;

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

export async function listMedia(
  actor: AdminActor,
  options: MediaQuery,
): Promise<Paginated<MediaItem>> {
  assertCan(actor, "media:manage");
  const params: unknown[] = [];
  let where = "";
  if (options.search) {
    params.push(`%${options.search.replace(/[%_\\]/g, "\\$&")}%`);
    where = `where filename ilike $1 or alt ilike $1`;
  }
  const offset = (options.page - 1) * MEDIA_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<MediaRow>(`select * from ${MEDIA_TABLE} ${where} order by created_at desc limit ${MEDIA_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${MEDIA_TABLE} ${where}`, params),
  ]);
  return { items: rows.map(toMediaItem), total: count?.total ?? 0, page: options.page, pageSize: MEDIA_PAGE_SIZE };
}

/** Step 1: reserve a unique path and get a signed URL the browser uploads to. */
export async function requestMediaUpload(
  actor: AdminActor,
  input: RequestUploadInput,
): Promise<SignedUpload> {
  assertCan(actor, "media:manage");
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const path = `uploads/${now.getUTCFullYear()}/${month}/${randomUUID()}.${EXTENSIONS[input.mimeType]}`;
  return createSignedUpload(mediaBucket(), path);
}

/** Step 2: after the upload succeeds, record it in the library. */
export async function finalizeMediaUpload(
  actor: AdminActor,
  input: FinalizeMediaInput,
): Promise<MediaItem> {
  assertCan(actor, "media:manage");
  const bucket = mediaBucket();
  if (!(await objectExists(bucket, input.path))) {
    throw new ConflictError("The upload didn't finish. Please try again.");
  }
  return transaction(async (client) => {
    const row = await queryOne<MediaRow>(
      `insert into ${MEDIA_TABLE} (bucket, path, url, filename, mime_type, size_bytes, width, height, alt, uploaded_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       on conflict (bucket, path) do update set alt = excluded.alt
       returning *`,
      [
        bucket,
        input.path,
        publicUrl(bucket, input.path),
        input.filename,
        input.mimeType,
        input.sizeBytes,
        input.width,
        input.height,
        input.alt,
        actor.userId,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "upload", entityType: ENTITY, entityId: row.id, summary: `Uploaded “${row.filename}”` });
    return toMediaItem(row);
  });
}

export async function updateMediaAlt(actor: AdminActor, id: string, alt: string): Promise<MediaItem> {
  assertCan(actor, "media:manage");
  return transaction(async (client) => {
    const row = await queryOne<MediaRow>(`update ${MEDIA_TABLE} set alt = $2 where id = $1 returning *`, [id, alt], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated alt text for “${row.filename}”` });
    return toMediaItem(row);
  });
}

/** Content tables that can hold image references (jsonb columns). */
const IMAGE_COLUMNS: Array<[table: string, columns: string[]]> = [
  ["site_settings", ["logo", "favicon", "og_image"]],
  ["page_content", ["content"]],
  ["services", ["cover", "body"]],
  ["case_studies", ["cover", "gallery", "challenge", "solution", "results"]],
  ["blog_posts", ["cover", "body"]],
  ["team_members", ["photo"]],
  ["testimonials", ["avatar"]],
  ["technologies", ["logo"]],
  ["job_openings", ["body"]],
];

/** Where an image URL is still referenced, e.g. ["services", "blog_posts"]. */
export async function findMediaUsage(url: string): Promise<string[]> {
  const checks = IMAGE_COLUMNS.map(
    ([table, columns]) =>
      `select '${table}' as source where exists (select 1 from ${table} where ${columns
        .map((column) => `strpos(${column}::text, $1) > 0`)
        .join(" or ")})`,
  );
  const rows = await query<{ source: string }>(checks.join(" union all "), [JSON.stringify(url).slice(1, -1)]);
  return rows.map((row) => row.source);
}

export async function deleteMedia(actor: AdminActor, id: string, options: DeleteMediaOptions = {}): Promise<void> {
  assertCan(actor, "media:manage");
  const item = await queryOne<MediaRow>(`select * from ${MEDIA_TABLE} where id = $1`, [id]);
  if (!item) throw new NotFoundError();

  if (!options.force) {
    const usage = await findMediaUsage(item.url);
    if (usage.length > 0) {
      throw new ConflictError(`This image is still used in: ${usage.map((u) => u.replace(/_/g, " ")).join(", ")}. Delete anyway?`);
    }
  }

  await removeObjects(item.bucket, [item.path]);
  await transaction(async (client) => {
    await client.query(`delete from ${MEDIA_TABLE} where id = $1`, [id]);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted “${item.filename}”` });
  });
}
