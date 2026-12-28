import { NextResponse } from "next/server";
import { cronAuthorised } from "@/lib/cron";
import { env } from "@/lib/env";
import { runScreening } from "@/services/cv-screening";
import { sendInterviewReminders } from "@/services/interviews";

export const maxDuration = 300;

/** Time for CV screening, leaving the rest of the five minutes for a batch that is halfway. */
const SCREENING_BUDGET_MS = 180_000;

/**
 * Hiring's background work, every 15 minutes (vercel.json): interview reminders, then the next CVs to screen. One
 * failing doesn't stop the other. Running it twice is harmless: a reminder is claimed once, and screening runs don't
 * overlap.
 */
export async function GET(request: Request) {
  if (!env().CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET isn’t set." }, { status: 503 });
  if (!cronAuthorised(request.headers.get("authorization"))) return NextResponse.json({ error: "Not allowed." }, { status: 401 });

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
  const screening = await attempt("cv screening", () => runScreening(SCREENING_BUDGET_MS));
  return NextResponse.json({ ok: failed.length === 0, reminders, screening, failed }, { status: failed.length ? 500 : 200 });
}
