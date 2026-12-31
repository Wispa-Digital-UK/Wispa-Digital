import { NextResponse } from "next/server";
import { cronAuthorised } from "@/lib/cron";
import { env } from "@/lib/env";
import { sendMeetingReminders } from "@/services/client-emails";
import { runDriveBackup } from "@/services/drive-backup";

export const maxDuration = 300;

/** Time for the backup, leaving some for the reminders before it. */
const BACKUP_BUDGET_MS = 240_000;

/**
 * The daily job. Emails reminders for meetings the team added by hand that start within a day, then backs up new CVs to
 * Google Drive. Vercel Cron calls it every morning with the secret by itself (vercel.json; hourly works too, on plans that
 * allow it); any other scheduler must send the same header. Running it twice is harmless: each meeting is reminded once
 * and each CV is copied once. A backup that doesn't work is shown in Hiring settings and never stops the reminders.
 */
export async function GET(request: Request) {
  if (!env().CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET isn’t set." }, { status: 503 });
  if (!cronAuthorised(request.headers.get("authorization"))) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  const attempt = async <T,>(name: string, work: () => Promise<T>): Promise<T | null> => {
    try {
      return await work();
    } catch (error) {
      console.error(`[cron] ${name} failed`, error);
      return null;
    }
  };
  const sent = await attempt("meeting reminders", sendMeetingReminders);
  const backup = await attempt("drive backup", () => runDriveBackup("daily", BACKUP_BUDGET_MS));
  if (sent === null) return NextResponse.json({ error: "Could not send the reminders." }, { status: 500 });
  return NextResponse.json({ ok: backup !== null, sent, backup: backup?.state ?? null }, { status: backup === null ? 500 : 200 });
}
