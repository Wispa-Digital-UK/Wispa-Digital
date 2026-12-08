export const ADMIN_ROLES = ["owner", "editor"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** The signed-in admin, as services and actions see them. */
export interface AdminActor {
  userId: string;
  email: string;
  name: string;
  role: AdminRole;
}
