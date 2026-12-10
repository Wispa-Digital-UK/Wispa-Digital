import "server-only";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { resolveRedirect } from "@/services/seo-redirects";

/**
 * For a route whose page wasn't found: follow a redirect saved for the address (a post that changed
 * slug, say), else show the 404 page. Routes the proxy skips, like /blog/*, rely on this.
 */
export async function redirectOrNotFound(path: string): Promise<never> {
  const target = await resolveRedirect(path).catch(() => null);
  if (target?.statusCode === 308) permanentRedirect(target.destination);
  if (target) redirect(target.destination);
  notFound();
}
