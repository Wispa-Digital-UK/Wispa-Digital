import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import type { RedirectLookup } from "@/types/seo";

const PROTECTED = /^\/(admin|preview|login)(\/|$)/;

/** Old addresses are looked up only for requests no page answers (see the last matcher), so real pages never wait on it. */
async function redirectFor(request: NextRequest): Promise<NextResponse> {
  const { pathname, search, origin } = request.nextUrl;
  try {
    const lookup = new URL("/api/seo/resolve", origin);
    lookup.searchParams.set("path", pathname);
    const referrer = request.headers.get("referer");
    if (referrer) lookup.searchParams.set("from", referrer);
    const response = await fetch(lookup, { signal: AbortSignal.timeout(2000) });
    const { destination, statusCode } = (await response.json()) as RedirectLookup;
    if (destination) {
      const target = new URL(destination, request.url);
      if (!target.search && search) target.search = search;
      return NextResponse.redirect(target, statusCode);
    }
  } catch (error) {
    console.error("[proxy] redirect lookup failed", error);
  }
  return NextResponse.next();
}

/**
 * Two jobs. Admin areas: an optimistic check that a session cookie exists (the real check, a valid
 * session and an admins row, runs in requireAdmin() on every admin page and Server Action).
 * Unknown addresses: send them on if the SEO page has a redirect for them.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  if (!PROTECTED.test(pathname)) return redirectFor(request);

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
  matcher: [
    "/admin/:path*",
    "/preview/:path*",
    "/login",
    // Everything no route answers. Keep the page list in step with src/config/pages, the (website) routes
    // and the (documents) routes for proposal and invoice links:
    // a path left out here would run this proxy on every visit to it.
    "/((?!_next/|api/|admin(?:/|$)|login$|preview/|proposal/|invoice/|blog(?:/|$)|about$|services(?:/|$)|case-studies(?:/|$)|careers(?:/|$)|contact$|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$|\\.well-known/|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|mp4|webm|woff2?|ttf|css|js|map|txt|xml|json|webmanifest)$).+)",
  ],
};
