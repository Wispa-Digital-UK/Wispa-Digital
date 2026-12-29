/**
 * Runs the app or a database script against the separate test database in .env.test.local, never the live one.
 * Usage:
 *   npm run test:db -- migrate
 *   npm run test:db -- admin --email you@example.com --password "a-long-password" --role hr
 *   npm run test:db -- dev
 *
 * Every setting that is only in .env.local is blanked, so a missing key can't fall back to the live site's. Email and
 * Cal.com stay off whatever the file says.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const COMMANDS: Record<string, string> = {
  migrate: "tsx scripts/migrate.ts",
  admin: "tsx scripts/create-admin.ts",
  dev: "next dev -p 3200",
};
const REQUIRED = ["DATABASE_URL", "DIRECT_URL", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "BETTER_AUTH_SECRET"];
const ALWAYS_OFF = ["RESEND_API_KEY", "CALCOM_API_KEY", "CALCOM_WEBHOOK_SECRET"];

const read = (file: string): Record<string, string> => (existsSync(file) ? (parseEnv(readFileSync(file, "utf8")) as Record<string, string>) : {});

/** Which database an address leads to. Supabase's pooler has one host for many projects; the user name tells them apart. */
function databaseOf(address: string): string[] {
  const url = new URL(address);
  const project = /(?:^|\.)([a-z0-9]{20})(?:\.|$)/;
  return [project.exec(url.username)?.[1] ?? project.exec(url.hostname)?.[1] ?? `${url.host}${url.pathname}`];
}

function settings(): Record<string, string> {
  const live = read(".env.local");
  const test = read(".env.test.local");
  const missing = REQUIRED.filter((name) => !test[name]);
  if (missing.length) throw new Error(`Add ${missing.join(", ")} to .env.test.local first, from the test project.`);
  const places = (env: Record<string, string>) => ["DATABASE_URL", "DIRECT_URL", "SUPABASE_URL"].flatMap((name) => (env[name] ? databaseOf(env[name]) : []));
  const shared = places(test).filter((place) => places(live).includes(place));
  if (shared.length) throw new Error(".env.test.local points at the live database. Nothing was run.");
  const blank = Object.fromEntries([...Object.keys(live), ...ALWAYS_OFF].map((name) => [name, ""]));
  return { ...blank, ...test, ...Object.fromEntries(ALWAYS_OFF.map((name) => [name, ""])), BETTER_AUTH_URL: "http://localhost:3200", NEXT_PUBLIC_SITE_URL: "http://localhost:3200" };
}

try {
  const [name, ...rest] = process.argv.slice(2);
  const command = COMMANDS[name];
  if (!command) throw new Error(`Say what to run: ${Object.keys(COMMANDS).join(", ")}.`);
  const env = settings();
  const [program, ...args] = command.split(" ");
  const bin = program === "next" ? "node_modules/next/dist/bin/next" : "node_modules/tsx/dist/cli.mjs";
  spawn(process.execPath, [bin, ...args, ...rest], { stdio: "inherit", env: { ...process.env, ...env } }).on("exit", (code) => process.exit(code ?? 1));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
