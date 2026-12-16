import { allPermissions, defaultGrants } from "@/config/permissions";
import { PermissionError } from "@/lib/errors";
import type { AdminActor, AdminRole, Permission } from "@/types/auth";

const known = new Set<string>(allPermissions);

/**
 * What a role can do: everything for admins, otherwise the matrix saved on the Users page
 * (`stored`), or the defaults when nothing has been saved for the role.
 */
export function permissionsFor(role: AdminRole, stored: readonly string[] | null): Permission[] {
  if (role === "admin") return allPermissions;
  if (!stored) return defaultGrants[role];
  return stored.filter((permission): permission is Permission => known.has(permission));
}

export function can(actor: Pick<AdminActor, "permissions">, permission: Permission): boolean {
  return actor.permissions.includes(permission);
}

/** Server-side guard used at the top of every service function that reads or changes protected data. */
export function assertCan(actor: Pick<AdminActor, "permissions">, permission: Permission): void {
  if (!can(actor, permission)) throw new PermissionError();
}
