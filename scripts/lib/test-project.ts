import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { TEST_PROJECT } from "../../src/config/drive";
import { apiProject, databaseProject } from "../../src/lib/supabase-project";

/*
 * The settings of the separate test project, for test commands only. Everything stops unless each address leads to that
 * project. An error names the setting that is wrong and never shows its value.
 */

export { TEST_PROJECT };

export const TEST_ENV_FILE = ".env.test.local";
const REQUIRED = ["DATABASE_URL", "DIRECT_URL", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "BETTER_AUTH_SECRET"];
/** Nothing is emailed or booked from a test, whatever the file says. */
const ALWAYS_OFF = ["RESEND_API_KEY", "CALCOM_BASE_URL", "CALCOM_USERNAME", "CALCOM_API_URL", "CALCOM_API_KEY", "CALCOM_WEBHOOK_SECRET"];

const read = (file: string): Record<string, string> => (existsSync(file) ? (parseEnv(readFileSync(file, "utf8")) as Record<string, string>) : {});

/** Stops unless this setting's address is the test project's. */
function checkAddress(name: string, address: string, projectOf: (address: string) => string | null): void {
  if (/\[?YOUR-[A-Z-]*PASSWORD\]?/i.test(address)) throw new Error(`${name} still has the password placeholder in it. Put the test project's database password there. Nothing was run.`);
  if (!URL.canParse(address)) throw new Error(`${name} isn't a complete address. Copy it again. If the password has symbols, reset it to letters and numbers only. Nothing was run.`);
  if (projectOf(address) !== TEST_PROJECT) throw new Error(`${name} doesn't point at the test project (${TEST_PROJECT}). Nothing was run.`);
}

/** Checks every address on its own, as one could be the live site's by mistake. */
export function checkTestSettings(settings: Record<string, string>): void {
  const missing = REQUIRED.filter((name) => !settings[name]?.trim());
  if (missing.length) throw new Error(`Fill in ${missing.join(", ")} in ${TEST_ENV_FILE} first, from the test project. Nothing was run.`);
  checkAddress("DATABASE_URL", settings.DATABASE_URL, databaseProject);
  checkAddress("DIRECT_URL", settings.DIRECT_URL, databaseProject);
  checkAddress("SUPABASE_URL", settings.SUPABASE_URL, apiProject);
}

/**
 * What a test command runs with. Settings that are only in .env.local are blanked, so a missing one can't fall back to
 * the live site's.
 */
export function testSettings(): Record<string, string> {
  const test = read(TEST_ENV_FILE);
  checkTestSettings(test);
  const blank = (names: string[]) => Object.fromEntries(names.map((name) => [name, ""]));
  return { ...blank(Object.keys(read(".env.local"))), ...test, ...blank(ALWAYS_OFF), BETTER_AUTH_URL: "http://localhost:3200", NEXT_PUBLIC_SITE_URL: "http://localhost:3200" };
}
