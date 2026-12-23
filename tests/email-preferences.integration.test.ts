import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import type { EmailPreferences } from "@/types/models/portal";
import type { PortalActor } from "@/types/auth";

/*
 * The profile's email switches, through the real services and database: saved, read back, and honoured by the check
 * the client emails go through. Runs only with PREFS_TESTS=1, on a "Sudais testing" login. Email is switched off (no
 * Resend key); the login's settings are put back as they were and the activity lines go at the end.
 */
const enabled = process.env.PREFS_TESTS === "1";
const TEST_CLIENT = "Sudais testing";

describe("email preferences", { skip: !enabled && "set PREFS_TESTS=1 to run against the real database" }, () => {
  const started = new Date();
  let db: typeof import("@/lib/db") | undefined;
  let account: typeof import("@/services/portal-account");
  let emails: typeof import("@/services/emails");
  let me: PortalActor | undefined;
  let before_: EmailPreferences | undefined;

  before(async () => {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const match = /^([A-Z_]+)=(.*)$/.exec(line);
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^"|"$/g, "");
    }
    delete process.env.RESEND_API_KEY;
    db = await import("@/lib/db");
    account = await import("@/services/portal-account");
    emails = await import("@/services/emails");
    const login = await db.queryOne<{ user_id: string; email: string; name: string; client_id: string }>(
      `select pu.user_id, u.email, u.name, c.id as client_id from clients c join portal_users pu on pu.client_id = c.id and pu.status = 'active'
       join users u on u.id = pu.user_id where c.name = $1 order by u.created_at limit 1`,
      [TEST_CLIENT],
    );
    assert.ok(login, `${TEST_CLIENT} needs an active portal login`);
    me = { userId: login.user_id, email: login.email, name: login.name, clientId: login.client_id, clientName: TEST_CLIENT, photo: null, permissions: ["messages", "meetings"] };
    before_ = (await account.getPortalProfile(me)).emails;
  });

  after(async () => {
    if (!db) return;
    try {
      if (me && before_) {
        await account.updateEmailPreferences(me, before_);
        await db.query(`delete from activity_log where actor_id = $1 and summary like '%portal email settings' and created_at >= $2`, [me.userId, started]);
      }
    } finally {
      await db.getPool().end();
    }
  });

  test("a switch turned off stops that kind of email to this login only", async () => {
    assert.ok(me);
    await account.updateEmailPreferences(me, { messages: false, progress: false, meetings: true });
    assert.deepEqual((await account.getPortalProfile(me)).emails, { messages: false, progress: false, meetings: true });

    assert.equal(await emails.emailWanted(me.clientId, me.email, "progress"), false);
    assert.equal(await emails.emailWanted(me.clientId, me.email.toUpperCase(), "messages"), false, "the address is matched whatever its case");
    assert.equal(await emails.emailWanted(me.clientId, me.email, "meetings"), true);
    assert.equal(await emails.emailWanted(me.clientId, "qa-test-contact@example.com", "progress"), true, "a contact without a login still gets it");
    assert.equal(await emails.emailWanted("00000000-0000-4000-8000-000000000000", me.email, "progress"), true, "another client's switch never applies");

    const recipients = await db!.query<{ email: string }>(
      `select u.email from portal_users pu join users u on u.id = pu.user_id
       where pu.client_id = $1 and pu.status = 'active' and 'messages' = any(pu.permissions) and pu.email_on_messages`,
      [me.clientId],
    );
    assert.ok(!recipients.some((row) => row.email === me!.email), "message emails skip a login that turned them off");
  });
});
