import { PermissionError } from "@/lib/errors";
import type { AdminActor, AdminRole } from "@/types/auth";

export type Permission =
  | "content:write"
  | "media:manage"
  | "settings:write"
  | "inbox:manage"
  | "activity:read"
  | "users:manage";

const editorPermissions: readonly Permission[] = [
  "content:write",
  "media:manage",
  "settings:write",
  "inbox:manage",
  "activity:read",
];

const grants: Record<AdminRole, readonly Permission[]> = {
  owner: [...editorPermissions, "users:manage"],
  editor: editorPermissions,
};

export function can(role: AdminRole, permission: Permission): boolean {
  return grants[role].includes(permission);
}

/** Server-side guard used at the top of every mutating service function. */
export function assertCan(actor: Pick<AdminActor, "role">, permission: Permission): void {
  if (!can(actor.role, permission)) throw new PermissionError();
}
