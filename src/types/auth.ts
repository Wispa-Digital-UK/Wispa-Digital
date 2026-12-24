import type { createAuth } from "@/lib/auth";
import type { ActionResult, ActionState } from "@/types/actions";
import type { PortalUserStatus } from "@/types/models/portal";
import type { PortalPermission } from "@/types/models/projects";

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
  "jobs",
  "applicants",
  "interviews",
  "hrdocs",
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

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete", "publish", "decide", "export"] as const;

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
  /** The sign-in action; the admin one unless the client portal passes its own. */
  action?: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  placeholder?: string;
}

export type LoginPanelProps = Pick<PageProps<"/login">, "searchParams">;

export type PortalLoginPanelProps = Pick<PageProps<"/portal/login">, "searchParams">;

/** What the portal session check reads for a user: their client and whether they may sign in. */
export interface PortalAccess {
  clientId: string;
  clientName: string;
  /** Read fresh, so a name changed on Profile shows at once (the session cookie keeps the old one a while). */
  name: string;
  /** users.image: where their profile photo is stored, or null. */
  image: string | null;
  status: PortalUserStatus;
  /** Also has an admins row. Such a user is treated as staff and kept out of the portal. */
  staff: boolean;
  permissions: PortalPermission[];
}

/** A signed-in client on /portal. `clientId` comes from their portal_users row, never from the request. */
export interface PortalActor {
  userId: string;
  email: string;
  name: string;
  clientId: string;
  clientName: string;
  /** Their profile photo's address in the portal, or null when they haven't added one. */
  photo: string | null;
  /** What this login may do besides seeing its projects, deliverables and documents. */
  permissions: PortalPermission[];
}

export interface AcceptInviteFormProps {
  token: string;
  email: string;
  /** The admin invite's action unless the client portal passes its own. */
  action?: (state: ActionState, formData: FormData) => Promise<ActionResult>;
}

export type PortalInvitePanelProps = Pick<PageProps<"/portal/invite/[token]">, "params">;

/** The invite page's token, read behind a Suspense boundary. */
export type InvitePanelProps = Pick<PageProps<"/login/invite/[token]">, "params">;
