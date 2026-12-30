import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { DRIVE_STATE_COOKIE, driveStateCookie, readDriveState } from "@/lib/drive-state";
import { hiringPaths } from "@/lib/hiring-links";
import { getAdminSession } from "@/lib/session";
import { finishConnecting } from "@/services/drive-connections";
import type { DriveConnectCode } from "@/types/drive";

export const maxDuration = 60;

/** Where Google sends the admin back to, with a one-time code. How it went travels on as one word. */
export async function GET(request: NextRequest) {
  const base = env().BETTER_AUTH_URL;
  const actor = await getAdminSession();
  if (!actor) return NextResponse.redirect(new URL("/login", base));
  if (actor.role !== "admin") return new Response("Only an admin can connect Google Drive.", { status: 403, headers: { "Cache-Control": "no-store" } });

  const { searchParams } = request.nextUrl;
  const account = readDriveState(searchParams.get("state"), request.cookies.get(DRIVE_STATE_COOKIE)?.value);
  const code = searchParams.get("code");
  const finish = async (): Promise<DriveConnectCode> => {
    if (account === false) return "expired";
    if (!code) return "cancelled";
    try {
      return await finishConnecting(actor, code, account);
    } catch (error) {
      console.error("[drive] connecting failed", { name: error instanceof Error ? error.name : "unknown" });
      return "failed";
    }
  };
  const response = NextResponse.redirect(new URL(`${hiringPaths.settings}?drive=${await finish()}#drive-backup`, base));
  response.cookies.set(DRIVE_STATE_COOKIE, "", { ...driveStateCookie(base.startsWith("https:")), maxAge: 0 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
