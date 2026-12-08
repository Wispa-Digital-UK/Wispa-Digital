/**
 * Creates an admin, or updates an existing one's role (and password with --reset).
 * Usage:
 *   npm run admin:create -- --email jane@example.com --name "Jane" --role editor --password "a-long-password"
 *   npm run admin:create -- --email jane@example.com --password "new-password" --reset
 */
import { parseArgs } from "node:util";
import { upsertAdminUser } from "./lib/admin-user";
import { connect } from "./lib/db";

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      role: { type: "string" },
      password: { type: "string" },
      reset: { type: "boolean", default: false },
    },
  });

  if (!values.email || !values.password) {
    throw new Error("Required: --email and --password. Optional: --name, --role owner|editor, --reset");
  }
  if (values.role !== undefined && values.role !== "owner" && values.role !== "editor") throw new Error("--role must be owner or editor");

  const client = await connect();
  try {
    const status = await upsertAdminUser(client, {
      email: values.email,
      name: values.name ?? values.email.split("@")[0],
      password: values.password,
      role: values.role,
      resetPassword: values.reset,
    });
    console.log(`✓ Admin ${status}: ${values.email}${values.role ? ` (${values.role})` : ""}`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
