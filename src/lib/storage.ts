import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { StorageError } from "@/lib/errors";
import { supabaseKeyKind, supabaseProject } from "@/lib/supabase-key";
import type { SignedUpload, StoredObjectInfo } from "@/types/services";

let client: SupabaseClient | undefined;

/** Service-role Supabase client, used for Storage only (never sent to the browser). */
function supabase(): SupabaseClient {
  if (!client) {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = env();
    client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function mediaBucket(): string {
  return env().SUPABASE_MEDIA_BUCKET;
}

export function privateBucket(): string {
  return env().SUPABASE_PRIVATE_BUCKET;
}

export function publicUrl(bucket: string, path: string): string {
  return supabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/**
 * Logs what storage really said (never shown to anyone) and returns the error the person sees. The log also names the
 * project and the kind of key this server uses (never the key), because a 404 bucket or a refused key here nearly
 * always means SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY points at another project or isn't the secret key.
 */
function storageFailure(operation: string, bucket: string, path: string, error: unknown): StorageError {
  const detail = error && typeof error === "object" ? { message: (error as Error).message, status: (error as { status?: unknown; statusCode?: unknown }).statusCode ?? (error as { status?: unknown }).status } : error;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = env();
  console.error(`[storage] ${operation} failed`, { bucket, path, detail, project: supabaseProject(SUPABASE_URL), key: supabaseKeyKind(SUPABASE_SERVICE_ROLE_KEY) });
  return new StorageError();
}

/** A one-time URL the browser can PUT a file to, so large files skip our server. */
export async function createSignedUpload(
  bucket: string,
  path: string,
): Promise<SignedUpload> {
  const { data, error } = await supabase().storage.from(bucket).createSignedUploadUrl(path).catch((thrown: unknown) => ({ data: null, error: thrown }));
  if (error || !data) throw storageFailure("creating an upload URL", bucket, path, error ?? "no URL returned");
  return { signedUrl: data.signedUrl, path: data.path };
}

/** True when an object exists at `path`. */
export async function objectExists(bucket: string, path: string): Promise<boolean> {
  const { data, error } = await supabase().storage.from(bucket).exists(path);
  if (error) return false;
  return data;
}

/** An uploaded object's type and size, or null when nothing is there. */
export async function objectInfo(bucket: string, path: string): Promise<StoredObjectInfo | null> {
  const { data, error } = await supabase().storage.from(bucket).info(path);
  if (error || !data) return null;
  return { mimeType: data.contentType ?? "application/octet-stream", size: data.size ?? 0 };
}

/** Stores a file. Paths are never reused (each holds a UUID), so files can be cached for a year. */
export async function uploadObject(
  bucket: string,
  path: string,
  body: Blob | Buffer,
  contentType: string,
): Promise<void> {
  const { error } = await supabase()
    .storage.from(bucket)
    .upload(path, body, { contentType, upsert: false, cacheControl: "31536000" });
  if (error) throw storageFailure("uploading", bucket, path, error);
}

export async function downloadObject(bucket: string, path: string): Promise<Buffer> {
  const { data, error } = await supabase().storage.from(bucket).download(path);
  if (error || !data) throw new Error(`Could not read file: ${error?.message ?? "unknown error"}`);
  return Buffer.from(await data.arrayBuffer());
}

export async function removeObjects(bucket: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase().storage.from(bucket).remove(paths);
  if (error) throw new Error(`Could not delete file: ${error.message}`);
}

/** Short-lived download link for a private file. */
export async function signedDownloadUrl(
  bucket: string,
  path: string,
  filename: string,
  expiresInSeconds = 600,
): Promise<string> {
  const { data, error } = await supabase()
    .storage.from(bucket)
    .createSignedUrl(path, expiresInSeconds, { download: filename })
    .catch((thrown: unknown) => ({ data: null, error: thrown }));
  if (error || !data) throw storageFailure("signing a download link", bucket, path, error ?? "no URL returned");
  return data.signedUrl;
}

/** Short-lived link that opens a private file in the browser (PDFs and images), for previews. */
export async function signedViewUrl(bucket: string, path: string, expiresInSeconds = 300): Promise<string> {
  const { data, error } = await supabase()
    .storage.from(bucket)
    .createSignedUrl(path, expiresInSeconds)
    .catch((thrown: unknown) => ({ data: null, error: thrown }));
  if (error || !data) throw storageFailure("signing a preview link", bucket, path, error ?? "no URL returned");
  return data.signedUrl;
}
