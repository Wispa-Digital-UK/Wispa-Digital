import { PermissionError } from "@/lib/errors";
import type { PortalActor } from "@/types/auth";
import type { PortalPermission } from "@/types/models/projects";

/**
 * What a portal login may do besides seeing its projects, deliverables and documents, set per login by the team on a
 * project's Contacts tab: approvals, messages and milestones.
 */
export function portalCan(actor: Pick<PortalActor, "permissions">, permission: PortalPermission): boolean {
  return actor.permissions.includes(permission);
}

/** For portal services: refuses the call outright when the login lacks the permission. */
export function assertPortalCan(actor: Pick<PortalActor, "permissions">, permission: PortalPermission): void {
  if (!portalCan(actor, permission)) throw new PermissionError("Your login doesn’t include this. Ask the person who manages your account at Wispa.");
}
