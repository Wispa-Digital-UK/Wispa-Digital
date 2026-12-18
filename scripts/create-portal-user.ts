/**
 * Gives a client a portal login, or resets one's password with --reset. The client is found by its email
 * as saved on the client record in the admin.
 * Usage:
 *   npm run portal:user -- --client accounts@acme.com --email jane@acme.com --name "Jane" --password "a-long-password"
 *   npm run portal:user -- --client accounts@acme.com --email jane@acme.com --password "new-password" --reset
 */
import { parseArgs } from "node:util";
import { connect } from "./lib/db";
import { upsertPortalUser } from "./lib/portal-user";

async function main() {
  const { values } = parseArgs({
    options: {
      client: { type: "string" },
      email: { type: "string" },
      name: { type: "string" },
      password: { type: "string" },
      reset: { type: "boolean", default: false },
    },
  });

  if (!values.client || !values.email || !values.password) {
    throw new Error("Required: --client (the client's email), --email and --password. Optional: --name, --reset");
  }

  const db = await connect();
  try {
    const found = await db.query<{ id: string; label: string }>(
      "select id, coalesce(company, name) as label from clients where lower(email) = lower($1)",
      [values.client],
    );
    if (found.rowCount !== 1) {
      throw new Error(found.rowCount ? `More than one client has the email ${values.client}.` : `No client has the email ${values.client}.`);
    }
    const status = await upsertPortalUser(db, {
      email: values.email,
      name: values.name ?? values.email.split("@")[0],
      password: values.password,
      clientId: found.rows[0].id,
      resetPassword: values.reset,
    });
    console.log(`✓ Portal login ${status}: ${values.email} → ${found.rows[0].label}`);
  } finally {
    await db.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
