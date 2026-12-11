import "server-only";
import { randomUUID } from "node:crypto";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { canOptimise, optimiseImage } from "@/lib/image-processing";
import { mediaKindOf } from "@/lib/media-kinds";
import { variantPath } from "@/lib/media-variants";
import { assertCan } from "@/lib/permissions";
import { createSignedUpload, downloadObject, mediaBucket, objectExists, publicUrl, removeObjects, uploadObject } from "@/lib/storage";
import { MEDIA_TABLE, toMediaItem } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { jsonb } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { ImageRef, Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { MediaItem, MediaRow, MediaVariant } from "@/types/models/system";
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
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export async function listMedia(actor: AdminActor, options: MediaQuery): Promise<Paginated<MediaItem>> {
  assertCan(actor, "media:manage");
  const params: unknown[] = [];
  const conditions: string[] = [];
  if (options.search) {
    params.push(`%${options.search.replace(/[%_\\]/g, "\\$&")}%`);
    conditions.push(`(filename ilike $${params.length} or alt ilike $${params.length})`);
  }
  if (options.kind) {
    params.push(options.kind);
    conditions.push(`kind = $${params.length}`);
  }
  const where = conditions.length ? `where ${conditions.join(" and ")}` : "";
  const offset = (options.page - 1) * MEDIA_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<MediaRow>(`select * from ${MEDIA_TABLE} ${where} order by created_at desc limit ${MEDIA_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${MEDIA_TABLE} ${where}`, params),
  ]);
  return { items: rows.map(toMediaItem), total: count?.total ?? 0, page: options.page, pageSize: MEDIA_PAGE_SIZE };
}

/** Step 1: reserve a unique path and get a signed URL the browser uploads to. */
export async function requestMediaUpload(actor: AdminActor, input: RequestUploadInput): Promise<SignedUpload> {
  assertCan(actor, "media:manage");
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const path = `uploads/${now.getUTCFullYear()}/${month}/${randomUUID()}.${EXTENSIONS[input.mimeType]}`;
  return createSignedUpload(mediaBucket(), path);
}

/** What gets recorded for an upload: the file as stored, after any optimisation. */
interface StoredFile {
  path: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  originalSizeBytes: number | null;
  variants: MediaVariant[];
  blur: string | null;
}

/**
 * Re-encodes an uploaded image as WebP sizes in a folder named after the upload, then deletes the
 * original. If the file can't be read as an image, it is kept exactly as uploaded.
 */
async function optimiseUpload(bucket: string, input: FinalizeMediaInput): Promise<StoredFile> {
  const asUploaded: StoredFile = {
    path: input.path,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    width: input.width,
    height: input.height,
    originalSizeBytes: input.originalSizeBytes,
    variants: [],
    blur: null,
  };
  if (!canOptimise(input.mimeType)) return asUploaded;

  const optimised = await optimiseImage(await downloadObject(bucket, input.path)).catch((error: unknown) => {
    console.error("[media] could not optimise upload, keeping the original", error);
    return null;
  });
  if (!optimised) return asUploaded;

  const folder = input.path.replace(/\.[a-z0-9]+$/, "");
  const variants = optimised.variants.map((variant) => ({
    width: variant.width,
    height: variant.height,
    path: variantPath(folder, variant.width),
    sizeBytes: variant.data.byteLength,
  }));
  try {
    await Promise.all(optimised.variants.map((variant, i) => uploadObject(bucket, variants[i].path, variant.data, "image/webp")));
  } catch (error) {
    await removeObjects(bucket, variants.map((variant) => variant.path)).catch(() => undefined);
    throw error;
  }
  await removeObjects(bucket, [input.path]).catch((error: unknown) => console.error("[media] could not delete the original upload", error));

  const largest = variants[variants.length - 1];
  return {
    path: largest.path,
    mimeType: "image/webp",
    sizeBytes: largest.sizeBytes,
    width: largest.width,
    height: largest.height,
    originalSizeBytes: input.sizeBytes,
    variants,
    blur: optimised.blur,
  };
}

/** Step 2: after the upload succeeds, optimise it (images) and record it in the library. */
export async function finalizeMediaUpload(actor: AdminActor, input: FinalizeMediaInput): Promise<MediaItem> {
  assertCan(actor, "media:manage");
  const bucket = mediaBucket();
  if (!(await objectExists(bucket, input.path))) {
    throw new ConflictError("The upload didn't finish. Please try again.");
  }
  const kind = mediaKindOf(input.mimeType);
  const file = await optimiseUpload(bucket, input);

  return transaction(async (client) => {
    const row = await queryOne<MediaRow>(
      `insert into ${MEDIA_TABLE} (
         bucket, path, url, filename, mime_type, size_bytes, width, height, alt, kind,
         original_size_bytes, variants, blur_data_url, poster, duration_seconds, uploaded_by
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       on conflict (bucket, path) do update set alt = excluded.alt
       returning *`,
      [
        bucket,
        file.path,
        publicUrl(bucket, file.path),
        input.filename,
        file.mimeType,
        file.sizeBytes,
        file.width,
        file.height,
        input.alt,
        kind,
        file.originalSizeBytes,
        JSON.stringify(file.variants),
        file.blur,
        kind === "video" ? jsonb(input.poster) : null,
        kind === "video" ? input.durationSeconds : null,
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

/** A video's poster: the frame (or image) shown before it plays. */
export async function updateMediaPoster(actor: AdminActor, id: string, poster: ImageRef | null): Promise<MediaItem> {
  assertCan(actor, "media:manage");
  return transaction(async (client) => {
    const row = await queryOne<MediaRow>(
      `update ${MEDIA_TABLE} set poster = $2 where id = $1 and kind = 'video' returning *`,
      [id, jsonb(poster)],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Changed the poster of “${row.filename}”` });
    return toMediaItem(row);
  });
}

/** Content tables that can hold media references (jsonb columns). */
const MEDIA_COLUMNS: Array<[table: string, columns: string[]]> = [
  ["site_settings", ["logo", "favicon", "og_image"]],
  ["page_content", ["content"]],
  ["services", ["cover", "body"]],
  ["case_studies", ["cover", "gallery", "challenge", "solution", "results"]],
  ["blog_posts", ["cover", "body"]],
  ["team_members", ["photo"]],
  ["testimonials", ["avatar"]],
  ["technologies", ["logo"]],
  ["job_openings", ["body"]],
  ["media", ["poster"]],
];

/** Where a file URL is still referenced, e.g. ["services", "blog_posts"]. */
export async function findMediaUsage(url: string): Promise<string[]> {
  const checks = MEDIA_COLUMNS.map(
    ([table, columns]) =>
      `select '${table}' as source where exists (select 1 from ${table} where ${columns
        .map((column) => `strpos(${column}::text, $1) > 0`)
        .join(" or ")})`,
  );
  const rows = await query<{ source: string }>(checks.join(" union all "), [JSON.stringify(url).slice(1, -1)]);
  return rows.map((row) => (row.source === "media" ? "video posters" : row.source));
}

export async function deleteMedia(actor: AdminActor, id: string, options: DeleteMediaOptions = {}): Promise<void> {
  assertCan(actor, "media:manage");
  const item = await queryOne<MediaRow>(`select * from ${MEDIA_TABLE} where id = $1`, [id]);
  if (!item) throw new NotFoundError();

  if (!options.force) {
    const usage = await findMediaUsage(item.url);
    if (usage.length > 0) {
      throw new ConflictError(`This file is still used in: ${usage.map((u) => u.replace(/_/g, " ")).join(", ")}. Delete anyway?`);
    }
  }

  await removeObjects(item.bucket, [...new Set([item.path, ...item.variants.map((variant) => variant.path)])]);
  await transaction(async (client) => {
    await client.query(`delete from ${MEDIA_TABLE} where id = $1`, [id]);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted “${item.filename}”` });
  });
}
