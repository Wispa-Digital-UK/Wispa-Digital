import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { sendMeetingReminders } from "@/services/client-emails";

/** True when the request carries "Authorization: Bearer <CRON_SECRET>", compared in constant time. */
function authorised(header: string | null): boolean {
  const secret = env().CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * Emails reminders for meetings the team added by hand that start within a day. Vercel Cron calls it every morning
 * with the secret by itself (vercel.json; hourly works too, on plans that allow it); any other scheduler must send
 * the same header. Running it twice is harmless: each meeting is reminded once.
 */
export async function GET(request: Request) {
  if (!env().CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET isn’t set." }, { status: 503 });
  if (!authorised(request.headers.get("authorization"))) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  try {
    const sent = await sendMeetingReminders();
    return NextResponse.json({ ok: true, sent });
  } catch (error) {
    console.error("[cron] meeting reminders failed", error);
    return NextResponse.json({ error: "Could not send the reminders." }, { status: 500 });
  }
}
