import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getAdminRole } from "@/services/admin-users";
import type { Permission } from "@/types/auth";
import type { AdminActor } from "@/types/auth";

/**
 * Data Access Layer for the signed-in admin. Reads the session cookie, so call
 * it only inside a <Suspense> boundary (or a Server Action). Deduped per request.
 */
export const getAdminSession = cache(async (): Promise<AdminActor | null> => {
  // Read the request first: during prerendering this suspends before any
  // secrets or DB connections are touched.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;

  const role = await getAdminRole(session.user.id);
  if (!role) return null;

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role,
  };
});

/** Redirects to /login when there is no valid admin session. */
export async function requireAdmin(): Promise<AdminActor> {
  const actor = await getAdminSession();
  if (!actor) redirect("/login?session=expired");
  return actor;
}

/** For pages: sends admins without `permission` back to the dashboard. */
export async function requirePermission(permission: Permission): Promise<AdminActor> {
  const actor = await requireAdmin();
  if (!can(actor.role, permission)) redirect("/admin?denied=1");
  return actor;
}
