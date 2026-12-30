import { NextResponse } from "next/server";
import { cronAuthorised } from "@/lib/cron";
import { env } from "@/lib/env";
import { runScreening } from "@/services/cv-screening";
import { continueDriveBackup } from "@/services/drive-backup";
import { remindLate } from "@/services/hiring-reminders";
import { sendInterviewReminders } from "@/services/interviews";

export const maxDuration = 300;

/** Time for CV screening, leaving the rest of the five minutes for a batch that is halfway. */
const SCREENING_BUDGET_MS = 180_000;
/** When everything has to be done by. The backup comes last and gets what is left. */
const TOTAL_BUDGET_MS = 270_000;

/**
 * Hiring's background work, every 15 minutes (vercel.json): interview reminders, a word to the team about people who
 * have waited too long, the next CVs to screen, then what the Google Drive backup has left to do. One failing doesn't
 * stop the others. Running it twice is harmless: a reminder is claimed once, and screening and backup runs don't overlap.
 */
export async function GET(request: Request) {
  if (!env().CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET isn’t set." }, { status: 503 });
  if (!cronAuthorised(request.headers.get("authorization"))) return NextResponse.json({ error: "Not allowed." }, { status: 401 });

  const started = Date.now();
  const failed: string[] = [];
  const attempt = async <T,>(name: string, work: () => Promise<T>): Promise<T | null> => {
    try {
      return await work();
    } catch (error) {
      console.error(`[cron] ${name} failed`, error);
      failed.push(name);
      return null;
    }
  };
  const reminders = await attempt("interview reminders", sendInterviewReminders);
  const late = await attempt("late reminders", remindLate);
  const screening = await attempt("cv screening", () => runScreening(SCREENING_BUDGET_MS));
  const backup = await attempt("drive backup", () => continueDriveBackup(TOTAL_BUDGET_MS - (Date.now() - started)));
  return NextResponse.json({ ok: failed.length === 0, reminders, late, screening, backup: backup?.state ?? null, failed }, { status: failed.length ? 500 : 200 });
}
