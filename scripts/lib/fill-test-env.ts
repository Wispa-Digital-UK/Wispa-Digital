import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { parseEnv } from "node:util";
import { checkTestSettings, TEST_ENV_FILE, TEST_PROJECT } from "./test-project";

/** Nothing shows while pasting, so people paste again: the same text several times over counts once. */
const once = (text: string): string => /^(.{8,}?)\1+$/.exec(text)?.[1] ?? text;

/** Asks one question at a time. What is typed or pasted is never shown. */
async function ask(questions: string[]): Promise<string[]> {
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const input = createInterface({ input: process.stdin, output: silent, terminal: Boolean(process.stdin.isTTY) });
  input.on("SIGINT", () => process.exit(1));
  const lines = input[Symbol.asyncIterator]();
  const answers: string[] = [];
  for (const question of questions) {
    process.stdout.write(`\n${question}\n> `);
    const { value, done } = await lines.next();
    const answer = done ? "" : once(value.trim());
    if (!answer) throw new Error("\nNothing was entered, so nothing was saved. Run it again.");
    process.stdout.write(`(received, ${answer.length} characters)\n`);
    answers.push(answer);
  }
  input.close();
  return answers;
}

/** The pooler's address for one port, with this password. Symbols in it are made safe. */
function poolerAddress(copied: string, password: string, port: number): string {
  const address = copied.replace(/\[YOUR-[A-Z-]*PASSWORD\]/i, "x");
  if (!URL.canParse(address) || !new URL(address).hostname.endsWith(".pooler.supabase.com")) {
    throw new Error("That isn't the Transaction pooler address. In Supabase: Connect > Transaction pooler, then copy. Nothing was saved.");
  }
  const { username, hostname } = new URL(address);
  return `postgresql://${username}:${encodeURIComponent(password)}@${hostname}:${port}/postgres`;
}

/** Fills .env.test.local from three answers. The rest is worked out here. Saves only when it all belongs to the test project. */
export async function fillTestEnv(): Promise<void> {
  console.log("Open the wispa-test project in Supabase. What you paste stays hidden and is saved only on this computer.");
  const [copied, password, key] = await ask([
    "1 of 3. Connect > Transaction pooler: paste the address as it is",
    "2 of 3. The test project's database password",
    "3 of 3. Settings > API Keys: paste the secret key",
  ]);
  if (!/^(sb_secret_|eyJ)/.test(key)) throw new Error("That isn't a secret key: it starts with sb_secret_. Nothing was saved.");

  const file = readFileSync(TEST_ENV_FILE, "utf8");
  const values: Record<string, string> = {
    DATABASE_URL: poolerAddress(copied, password, 6543),
    DIRECT_URL: poolerAddress(copied, password, 5432),
    SUPABASE_URL: `https://${TEST_PROJECT}.supabase.co`,
    SUPABASE_SERVICE_ROLE_KEY: key,
    BETTER_AUTH_SECRET: parseEnv(file).BETTER_AUTH_SECRET || randomBytes(32).toString("hex"),
  };
  checkTestSettings(values);
  const filled = Object.entries(values).reduce((text, [name, value]) => text.replace(new RegExp(`^${name}=.*$`, "m"), () => `${name}=${value}`), file);
  writeFileSync(TEST_ENV_FILE, filled);
  console.log(`\n✓ Saved ${TEST_ENV_FILE}.`);
}

/** Puts only the database password in, for a file that has the rest. */
export async function fillTestPassword(): Promise<void> {
  const [password] = await ask(["The test project's database password. It stays hidden"]);
  const address = /^((?:DATABASE_URL|DIRECT_URL)=postgresql:\/\/[^:\n]+:).*(@[^@\n]+)$/gm;
  const filled = readFileSync(TEST_ENV_FILE, "utf8").replace(address, (_line, start: string, end: string) => `${start}${encodeURIComponent(password)}${end}`);
  checkTestSettings(parseEnv(filled) as Record<string, string>);
  writeFileSync(TEST_ENV_FILE, filled);
  console.log(`\n✓ Saved ${TEST_ENV_FILE}.`);
}
