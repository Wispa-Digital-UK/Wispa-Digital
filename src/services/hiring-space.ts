import "server-only";
import { SPACE_WARN, SUPABASE_LIMITS } from "@/config/drive";
import { query, queryOne } from "@/lib/db";
import { privateBucket } from "@/lib/storage";
import { formatBytes } from "@/lib/utils";
import { percentOf } from "@/models/drive";
import type { DriveNotice, SupabaseSpace } from "@/types/drive";

/** Supabase keeps a row for each stored file. Another Postgres doesn't have this table. */
const FILES_TABLE = "storage.objects";

const filesTableExists = async () => (await queryOne<{ there: boolean }>("select to_regclass($1) is not null as there", [FILES_TABLE]))?.there ?? false;

/** How much of the Supabase plan is used, or null where that can't be seen. */
export async function supabaseSpace(): Promise<SupabaseSpace | null> {
  try {
    if (!(await filesTableExists())) return null;
    const row = await queryOne<{ database: number; files: number }>(
      `select pg_database_size(current_database())::float8 as database, (select coalesce(sum((metadata ->> 'size')::float8), 0) from ${FILES_TABLE}) as files`,
    );
    if (!row) return null;
    const part = (used: number, limit: number) => ({ used, limit, percent: percentOf(used, limit) ?? 0 });
    return { database: part(row.database, SUPABASE_LIMITS.database), files: part(row.files, SUPABASE_LIMITS.files) };
  } catch (error) {
    console.error("[hiring] the space used in Supabase couldn't be read", { code: (error as { code?: string }).code });
    return null;
  }
}

/** The size of each stored CV, by its path. Empty where that can't be seen. */
export async function storedSizes(paths: string[]): Promise<Map<string, number>> {
  if (!(await filesTableExists())) return new Map();
  const rows = await query<{ name: string; size: number | null }>(`select name, (metadata ->> 'size')::float8 as size from ${FILES_TABLE} where bucket_id = $1 and name = any($2::text[])`, [privateBucket(), paths]);
  return new Map(rows.map((row) => [row.name, row.size ?? 0]));
}

/** Warns before the plan runs out, so nobody is surprised by a paid one. */
export async function warnAboutSupabase(notices: Map<string, DriveNotice>): Promise<void> {
  const space = await supabaseSpace();
  if (!space) return;
  for (const [key, label] of [
    ["database", "database"],
    ["files", "file storage"],
  ] as const) {
    const { used, limit, percent } = space[key];
    if (percent < SPACE_WARN) continue;
    notices.set(`supabase:${key}`, {
      title: `The portal’s ${label} is ${percent}% full`,
      message: `${formatBytes(used)} of ${formatBytes(limit)} in Supabase is used. Plan for a bigger plan, or free some space, before it is full.`,
      everyDays: 7,
    });
  }
}
