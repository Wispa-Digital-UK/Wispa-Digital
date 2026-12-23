import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { activePortalPermissions } from "@/config/projects";
import { photoUrl } from "@/lib/profile-photo";
import { getAdminSession, getAuthSession } from "@/lib/session";
import { getPortalAccess } from "@/services/portal";
import { portalCan } from "@/lib/portal-permissions";
import type { PortalActor } from "@/types/auth";
import type { PortalPermission } from "@/types/models/projects";

/**
 * Data Access Layer for the client portal: a session plus an active portal_users row, and no admins row
 * (staff never see the portal as a client). Read it inside a <Suspense> boundary. Deduped per request.
 */
export const getPortalSession = cache(async (): Promise<PortalActor | null> => {
  const session = await getAuthSession();
  if (!session) return null;
  const access = await getPortalAccess(session.user.id);
  if (!access || access.status !== "active" || access.staff) return null;
  return {
    userId: session.user.id,
    email: session.user.email,
    name: access.name,
    clientId: access.clientId,
    clientName: access.clientName,
    photo: photoUrl("/portal/photos", session.user.id, access.image),
    permissions: access.permissions.filter((permission) => activePortalPermissions.includes(permission)),
  };
});

/**
 * For every portal page and action. The client id it returns is the only one portal code may use:
 * never take one from a form, the query string or a route param. Staff are sent to /admin; everyone
 * else without a client login to the portal's sign-in.
 */
export async function requireClientSession(): Promise<PortalActor> {
  const actor = await getPortalSession();
  if (actor) return actor;
  if (await getAdminSession()) redirect("/admin");
  redirect("/portal/login?session=expired");
}


/** For a page of one part of the portal (finance, messages): a login without that permission finds nothing there. */
export async function requirePortalPermission(permission: PortalPermission): Promise<PortalActor> {
  const actor = await requireClientSession();
  if (!portalCan(actor, permission)) notFound();
  return actor;
}
