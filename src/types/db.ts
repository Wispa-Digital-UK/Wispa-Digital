import type { Pool, PoolClient } from "pg";

export type SslMode = "disable" | "no-verify" | "verify";

export type Queryable = Pool | PoolClient;

export interface PgError {
  code?: string;
  constraint?: string;
}

/** Result of a `select count(*)::int as total` query. */
export interface CountRow {
  total: number;
}

export interface SlugRow {
  slug: string;
}
