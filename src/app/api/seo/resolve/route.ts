import { after, NextResponse, type NextRequest } from "next/server";
import { normalizePath } from "@/lib/seo-paths";
import { logNotFound, recordRedirectHit, resolveRedirect } from "@/services/seo-redirects";

/**
 * Asked by the proxy, only for addresses no page answers: where a redirect sends them, or nothing
 * (and the miss goes in the 404 log). Counting happens after the response, so it adds no wait.
 */
export async function GET(request: NextRequest) {
  const path = normalizePath(request.nextUrl.searchParams.get("path") ?? "/");
  try {
    const target = await resolveRedirect(path);
    if (target) {
      after(() => recordRedirectHit(target.id).catch((error: unknown) => console.error("[seo] could not count a redirect", error)));
      return NextResponse.json({ destination: target.destination, statusCode: target.statusCode });
    }
    after(() => logNotFound(path, request.nextUrl.searchParams.get("from")).catch((error: unknown) => console.error("[seo] could not log a 404", error)));
  } catch (error) {
    console.error("[seo] redirect lookup failed", error);
  }
  return NextResponse.json({ destination: null });
}
