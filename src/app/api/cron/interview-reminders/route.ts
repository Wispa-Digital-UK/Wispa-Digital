import { NextResponse } from "next/server";
import { cronAuthorised } from "@/lib/cron";
import { env } from "@/lib/env";
import { sendInterviewReminders } from "@/services/interviews";

/**
 * Emails interview reminders a day and about an hour before, and tells the interviewers the hour before. It has to
 * run every 15 minutes, which Vercel's Hobby plan can't schedule, so call it from Supabase pg_cron (with pg_net) or
 * any scheduler that sends "Authorization: Bearer <CRON_SECRET>". Running it twice is harmless: each reminder is
 * claimed once.
 */
export async function GET(request: Request) {
  if (!env().CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET isn’t set." }, { status: 503 });
  if (!cronAuthorised(request.headers.get("authorization"))) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  try {
    const sent = await sendInterviewReminders();
    return NextResponse.json({ ok: true, sent });
  } catch (error) {
    console.error("[cron] interview reminders failed", error);
    return NextResponse.json({ error: "Could not send the reminders." }, { status: 500 });
  }
}
