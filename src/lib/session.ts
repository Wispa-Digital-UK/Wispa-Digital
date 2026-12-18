import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getAdminAccess } from "@/services/admin-users";
import { getPortalAccess } from "@/services/portal";
import type { AdminActor, Permission } from "@/types/auth";

/**
 * The signed-in user's session, staff or client, or null. Reads the session cookie, so call it
 * only inside a <Suspense> boundary (or a Server Action). Deduped per request.
 */
export const getAuthSession = cache(async () => {
  // Read the request first: during prerendering this suspends before any
  // secrets or DB connections are touched. A runtime prefetch does hand over
  // headers, but better-auth checks the cookie cache against Date.now(), so
  // the session itself waits for the real request.
  const requestHeaders = await headers();
  await connection();
  return getAuth().api.getSession({ headers: requestHeaders });
});

/** Data Access Layer for the signed-in admin: a session plus an active admins row. */
export const getAdminSession = cache(async (): Promise<AdminActor | null> => {
  const session = await getAuthSession();
  if (!session) return null;

  const access = await getAdminAccess(session.user.id);
  if (access?.status !== "active") return null;

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: access.role,
    permissions: access.permissions,
  };
});

/** Redirects to /login when there is no valid admin session, or a signed-in client to their portal. */
export async function requireAdmin(): Promise<AdminActor> {
  const actor = await getAdminSession();
  if (actor) return actor;
  const session = await getAuthSession();
  if (session && (await getPortalAccess(session.user.id))) redirect("/portal");
  redirect("/login?session=expired");
}

/** For pages: sends admins without `permission` back to the dashboard. */
export async function requirePermission(permission: Permission): Promise<AdminActor> {
  const actor = await requireAdmin();
  if (!can(actor, permission)) redirect("/admin?denied=1");
  return actor;
}
