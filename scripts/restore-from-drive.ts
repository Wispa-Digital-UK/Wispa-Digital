/**
 * Tries the Google Drive backup out: rebuilds the candidate list, with the CVs, in the test project. Never the live one.
 * Usage: npm run test:db -- restore "C:/path/to/the/unpacked/Wispa Hiring Backup"
 */
import { createClient } from "@supabase/supabase-js";
import { Client } from "pg";
import { uploadType } from "../src/lib/file-check";
import { restoreBackup } from "./lib/restore-drive";
import { testSettings } from "./lib/test-project";

async function main(folder: string | undefined): Promise<void> {
  if (!folder) throw new Error("Say which folder: the one you downloaded from Google Drive and unpacked.");
  const env = testSettings();
  const storage = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }).storage.from(env.SUPABASE_PRIVATE_BUCKET || "private");
  const client = new Client({ connectionString: env.DIRECT_URL.replace(/[?&]sslmode=[^&]*/, ""), ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    const result = await restoreBackup(folder, client, async (path, body, name) => {
      const { error } = await storage.upload(path, body, { contentType: uploadType({ name, type: "" }) });
      if (error) throw new Error(`A CV couldn't be put into the test project: ${error.message}`);
    });
    console.log(`✓ ${result.people} people and ${result.cvs} CVs are back in the test project.${result.already ? ` ${result.already} were there already.` : ""}`);
    if (result.missing.length) console.log(`These CVs are on the list but not in the folder:\n${result.missing.map((path) => `  ${path}`).join("\n")}`);
  } finally {
    await client.end();
  }
}

main(process.argv[2]).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
