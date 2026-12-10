import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic routing only: checks that a session cookie exists. The real
 * check (valid session + admins row) runs in requireAdmin() on every admin
 * page and Server Action.
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const hasSessionCookie = Boolean(getSessionCookie(request));

  // The editor's preview pages are admin-only too.
  if ((pathname.startsWith("/admin") || pathname.startsWith("/preview/")) && !hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // `session` is set when the admin layout rejected a stale cookie: show the
  // form instead of bouncing back to /admin in a loop.
  if (pathname === "/login" && hasSessionCookie && !searchParams.has("session")) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/preview/:path*", "/login"],
};
