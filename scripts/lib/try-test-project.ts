import { Client } from "pg";

/** Signs in to the test database at both addresses and reads nothing. Says in plain words what is wrong. */
export async function tryTestDatabase(settings: Record<string, string>): Promise<void> {
  await Promise.all(
    ["DATABASE_URL", "DIRECT_URL"].map(async (name) => {
      const client = new Client({ connectionString: settings[name], ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15_000 });
      try {
        await client.connect();
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "28P01") throw new Error("Supabase didn't accept the database password. Reset it in the wispa-test project, then run: npm run test:db -- password");
        throw new Error(`Couldn't reach the test database at ${name} (${code ?? "no answer"}). Check the internet, and that the project isn't paused.`);
      } finally {
        await client.end().catch(() => undefined);
      }
    }),
  );
}
