import { PermissionError } from "@/lib/errors";
import type { AdminActor, AdminRole, Permission } from "@/types/auth";

/**
 * What each role can do. Owners can do everything; admins run hiring, the inbox and SEO;
 * HR sees hiring only (applicants and job openings); editors look after the site's content and blog.
 */
const grants: Record<AdminRole, readonly Permission[]> = {
  owner: [
    "content:write",
    "careers:manage",
    "inbox:manage",
    "seo:manage",
    "media:manage",
    "settings:write",
    "activity:read",
    "activity:delete",
    "users:manage",
  ],
  admin: ["careers:manage", "inbox:manage", "seo:manage", "media:manage", "activity:read"],
  hr: ["careers:manage"],
  editor: ["content:write", "media:manage", "activity:read"],
};

/** Each role's name as people read it ("HR", not "Hr"). */
export const roleLabels: Record<AdminRole, string> = {
  owner: "Owner",
  admin: "Admin",
  hr: "HR",
  editor: "Editor",
};

/** What each role can do, in a few words, for the Users page and the account menu. */
export const roleSummaries: Record<AdminRole, string> = {
  owner: "everything, including users and site settings",
  admin: "hiring, inbox, SEO and media",
  hr: "hiring only: applicants and job openings",
  editor: "pages, content, blog and media",
};

export function can(role: AdminRole, permission: Permission): boolean {
  return grants[role].includes(permission);
}

/** Server-side guard used at the top of every service function that reads or changes protected data. */
export function assertCan(actor: Pick<AdminActor, "role">, permission: Permission): void {
  if (!can(actor.role, permission)) throw new PermissionError();
}
