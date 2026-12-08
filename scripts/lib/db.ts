import { Client } from "pg";

/** A single pg client for scripts. Prefers DIRECT_URL (session mode) for DDL. */
export async function connect(): Promise<Client> {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DIRECT_URL or DATABASE_URL in .env.local first (see .env.example).");
  }
  const url = new URL(connectionString);
  url.searchParams.delete("sslmode");
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  const mode = process.env.DATABASE_SSL ?? (isLocal ? "disable" : "no-verify");

  const client = new Client({
    connectionString: url.toString(),
    ssl: mode === "disable" ? undefined : { rejectUnauthorized: mode === "verify" },
  });
  await client.connect();
  return client;
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} in .env.local (see .env.example).`);
  return value;
}
