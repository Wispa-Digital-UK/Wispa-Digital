import type { createAuth } from "@/lib/auth";

export const ADMIN_ROLES = ["owner", "admin", "hr", "editor"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

/** The signed-in admin, as services and actions see them. */
export interface AdminActor {
  userId: string;
  email: string;
  name: string;
  role: AdminRole;
}

export type Auth = ReturnType<typeof createAuth>;

export type Permission =
  | "content:write"
  | "careers:manage"
  | "inbox:manage"
  | "seo:manage"
  | "media:manage"
  | "settings:write"
  | "activity:read"
  | "activity:delete"
  | "users:manage";

export interface LoginFormProps {
  /** Where to send the admin after signing in. */
  next?: string;
}

export type LoginPanelProps = Pick<PageProps<"/login">, "searchParams">;
