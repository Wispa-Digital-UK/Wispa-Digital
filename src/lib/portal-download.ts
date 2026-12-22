import "server-only";
import { getPortalSession } from "@/lib/portal-auth";
import { idSchema } from "@/lib/validations/common";
import type { PortalActor } from "@/types/auth";

/**
 * Answers a portal download: a fresh 2-minute signed link to the file when it is the signed-in client's,
 * otherwise 404 (the same for someone else's file, a hidden one and a bad id). Links on pages never expire
 * because each click asks for a new one.
 */
export async function redirectToPortalFile(ids: string[], resolve: (actor: PortalActor) => Promise<string | null>): Promise<Response> {
  const actor = await getPortalSession();
  if (!actor) return new Response("Sign in to download this file.", { status: 401 });
  if (ids.some((id) => !idSchema.safeParse(id).success)) return new Response("Not found", { status: 404 });
  const url = await resolve(actor).catch((error: unknown) => {
    console.error("[portal] download failed", error);
    return null;
  });
  return url ? Response.redirect(url, 302) : new Response("Not found", { status: 404 });
}
