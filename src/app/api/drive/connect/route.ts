import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { DRIVE_STATE_COOKIE, driveStateCookie, newDriveState } from "@/lib/drive-state";
import { hiringPaths } from "@/lib/hiring-links";
import { getAdminSession } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { startConnecting } from "@/services/drive-connections";

/** Sends an admin to Google to connect an account, or with ?account= to reconnect one. */
export async function GET(request: NextRequest) {
  const base = env().BETTER_AUTH_URL;
  const actor = await getAdminSession();
  if (!actor) return NextResponse.redirect(new URL("/login", base));
  if (actor.role !== "admin") return new Response("Only an admin can connect Google Drive.", { status: 403, headers: { "Cache-Control": "no-store" } });
  const account = idSchema.safeParse(request.nextUrl.searchParams.get("account"));
  const { state, cookie } = newDriveState(account.success ? account.data : null);
  try {
    const response = NextResponse.redirect(await startConnecting(actor, state, account.success ? account.data : null));
    response.cookies.set(DRIVE_STATE_COOKIE, cookie, driveStateCookie(base.startsWith("https:")));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return NextResponse.redirect(new URL(`${hiringPaths.settings}?drive=not_ready#drive-backup`, base));
    throw error;
  }
}
