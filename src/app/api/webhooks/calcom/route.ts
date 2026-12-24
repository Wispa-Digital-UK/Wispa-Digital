import { NextResponse } from "next/server";
import { calConfig, parseCalWebhook, verifyCalSignature } from "@/lib/calcom";
import { recordCalInterviewChange } from "@/services/cal-interviews";
import { recordCalChange } from "@/services/cal-meetings";

/** Cal.com bodies are small; anything much bigger isn't a booking. */
const MAX_BODY = 256 * 1024;

/**
 * Cal.com's webhook: BOOKING_CREATED, BOOKING_RESCHEDULED and BOOKING_CANCELLED. The body is checked against the
 * X-Cal-Signature-256 header with the shared secret before anything is read from it. Events this site doesn't use,
 * and bookings that are neither a project's nor an interview's, are answered 200 so Cal.com doesn't keep retrying them.
 */
export async function POST(request: Request) {
  const config = calConfig();
  if (!config) return NextResponse.json({ error: "Cal.com isn’t set up." }, { status: 503 });

  // Refuse an oversized body before reading it, when its length is declared; the check after reading covers the rest.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return NextResponse.json({ error: "Too large." }, { status: 413 });
  const body = await request.text();
  if (body.length > MAX_BODY) return NextResponse.json({ error: "Too large." }, { status: 413 });
  if (!verifyCalSignature(config, body, request.headers.get("x-cal-signature-256"))) {
    return NextResponse.json({ error: "Bad signature." }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Not JSON." }, { status: 400 });
  }
  const change = parseCalWebhook(json);
  if (!change) return NextResponse.json({ ok: true, ignored: true });

  try {
    const result = await recordCalChange(config, change);
    const interview = !result && (await recordCalInterviewChange(change));
    return NextResponse.json({ ok: true, ignored: !result && !interview, change: result?.change ?? null });
  } catch (error) {
    console.error("[calcom] webhook failed", error);
    return NextResponse.json({ error: "Could not save the booking." }, { status: 500 });
  }
}
