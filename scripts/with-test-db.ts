/**
 * Runs the app or a database script against the separate test project in .env.test.local, never the live one.
 * Usage:
 *   npm run test:db -- fill
 *   npm run test:db -- password
 *   npm run test:db -- check
 *   npm run test:db -- migrate
 *   npm run test:db -- admin --email you@example.com --password "a-long-password" --role hr
 *   npm run test:db -- dev
 *   npm run test:db -- restore "C:/path/to/the/folder/from/Google/Drive"
 */
import { spawn } from "node:child_process";
import { fillTestEnv, fillTestPassword } from "./lib/fill-test-env";
import { TEST_PROJECT, testSettings } from "./lib/test-project";
import { tryTestDatabase } from "./lib/try-test-project";

const COMMANDS: Record<string, string> = {
  migrate: "tsx scripts/migrate.ts",
  admin: "tsx scripts/create-admin.ts",
  dev: "next dev -p 3200",
  restore: "tsx scripts/restore-from-drive.ts",
};

async function run(name: string, rest: string[]): Promise<void> {
  if (!COMMANDS[name] && !["fill", "password", "check"].includes(name)) throw new Error(`Say what to run: fill, password, check, ${Object.keys(COMMANDS).join(", ")}.`);
  if (name === "fill") await fillTestEnv();
  if (name === "password") await fillTestPassword();
  const env = testSettings();
  if (!COMMANDS[name]) {
    console.log(`✓ Every address in .env.test.local is the test project's (${TEST_PROJECT}). Email and Cal.com are off.`);
    await tryTestDatabase(env);
    console.log("✓ Signed in to the test database. It is ready.");
    return;
  }
  const [program, ...args] = COMMANDS[name].split(" ");
  const bin = program === "next" ? "node_modules/next/dist/bin/next" : "node_modules/tsx/dist/cli.mjs";
  spawn(process.execPath, [bin, ...args, ...rest], { stdio: "inherit", env: { ...process.env, ...env } }).on("exit", (code) => process.exit(code ?? 1));
}

const [name = "", ...rest] = process.argv.slice(2);
run(name, rest).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
