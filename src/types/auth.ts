import type { createAuth } from "@/lib/auth";

export const ADMIN_ROLES = ["admin", "manager", "hr", "editor", "seo"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

/** Roles whose permissions can be changed on the Users page; admins always have everything. */
export type EditableRole = Exclude<AdminRole, "admin">;

export const ADMIN_STATUSES = ["active", "invited", "suspended"] as const;

/** Invited people haven't set a password yet; suspended people can't sign in. */
export type AdminStatus = (typeof ADMIN_STATUSES)[number];

export const PERMISSION_MODULES = [
  "analytics",
  "leads",
  "clients",
  "proposals",
  "invoices",
  "projects",
  "tasks",
  "deliverables",
  "content",
  "team",
  "media",
  "careers",
  "enquiries",
  "messages",
  "seo",
  "newsletter",
  "campaigns",
  "users",
  "activity",
  "integrations",
  "settings",
] as const;

export type PermissionModule = (typeof PERMISSION_MODULES)[number];

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete", "publish", "export"] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

/** One cell of the permission matrix, e.g. "leads:edit". */
export type Permission = `${PermissionModule}:${PermissionAction}`;

/** The signed-in admin, as services and actions see them. */
export interface AdminActor {
  userId: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: readonly Permission[];
}

/** What the session check reads for a user: their role, whether they may sign in, and what the role allows. */
export interface AdminAccess {
  role: AdminRole;
  status: AdminStatus;
  permissions: Permission[];
}

export interface PermissionModuleConfig {
  label: string;
  group: string;
  /** The actions that mean something for this module; the matrix shows only these. */
  actions: readonly PermissionAction[];
}

export type Auth = ReturnType<typeof createAuth>;

export interface LoginFormProps {
  /** Where to send the admin after signing in. */
  next?: string;
  /** Filled in when someone has just set their password from an invite. */
  email?: string;
}

export type LoginPanelProps = Pick<PageProps<"/login">, "searchParams">;

export interface AcceptInviteFormProps {
  token: string;
  email: string;
}

/** The invite page's token, read behind a Suspense boundary. */
export type InvitePanelProps = Pick<PageProps<"/login/invite/[token]">, "params">;
