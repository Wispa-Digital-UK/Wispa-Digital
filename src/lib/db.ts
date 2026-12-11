import "server-only";
import { Pool, type PoolClient, type PoolConfig, type QueryResultRow } from "pg";
import { env } from "@/lib/env";
import type { Queryable, SslMode } from "@/types/db";

/** Builds the pg config. Supabase needs TLS; its CA is not in Node's default store. */
function poolConfig(connectionString: string, sslMode: SslMode | undefined, max: number): PoolConfig {
  const url = new URL(connectionString);
  url.searchParams.delete("sslmode");
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  const mode: SslMode = sslMode ?? (isLocal ? "disable" : "no-verify");

  return {
    connectionString: url.toString(),
    max,
    // The database is far away (a new TLS connection costs over a second), so idle connections are kept
    // for a while instead of being reopened on the next click.
    idleTimeoutMillis: 5 * 60_000,
    keepAlive: true,
    connectionTimeoutMillis: 10_000,
    ssl: mode === "disable" ? undefined : { rejectUnauthorized: mode === "verify" },
  };
}

const globalForDb = globalThis as unknown as { wispaPool?: Pool };

/** One shared pool per server process (survives dev hot reloads). */
export function getPool(): Pool {
  if (!globalForDb.wispaPool) {
    const { DATABASE_URL, DATABASE_SSL, DATABASE_POOL_MAX } = env();
    const pool = new Pool(poolConfig(DATABASE_URL, DATABASE_SSL, DATABASE_POOL_MAX));
    pool.on("error", (error) => console.error("[db] idle client error", error));
    globalForDb.wispaPool = pool;
  }
  return globalForDb.wispaPool;
}

export async function query<T extends QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
  client: Queryable = getPool(),
): Promise<T[]> {
  const result = await client.query<T>(text, params as unknown[]);
  return result.rows;
}

export async function queryOne<T extends QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
  client: Queryable = getPool(),
): Promise<T | null> {
  const rows = await query<T>(text, params, client);
  return rows[0] ?? null;
}

/** Runs `fn` inside BEGIN/COMMIT, rolling back on any error. */
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
