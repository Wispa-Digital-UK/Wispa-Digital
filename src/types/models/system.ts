import type { AdminRole, AdminStatus } from "@/types/auth";
import type { MediaKind, SiteSettingsValues } from "@/types/config";
import type { ImageRef, SocialLink } from "@/types/content";

// --- Admin users -------------------------------------------------------------

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  created_at: Date;
  invited_at: Date | null;
  last_login_at: Date | null;
  last_seen_at: Date | null;
  invite_expires_at: Date | null;
  invite_expired: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: Date;
  invitedAt: Date | null;
  lastLoginAt: Date | null;
  lastSeenAt: Date | null;
  /** When the open invite stops working; null once they have accepted. */
  inviteExpiresAt: Date | null;
  inviteExpired: boolean;
}

/** An active admin as a choice, e.g. who a lead is assigned to. */
export interface TeamOption {
  value: string;
  label: string;
}

// --- Media -------------------------------------------------------------------

/** One compressed size of a library image, stored next to the others under the image's folder. */
export interface MediaVariant {
  width: number;
  height: number;
  path: string;
  sizeBytes: number;
}

export interface MediaRow {
  id: string;
  bucket: string;
  path: string;
  url: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  kind: MediaKind;
  original_size_bytes: number | null;
  variants: MediaVariant[];
  blur_data_url: string | null;
  poster: ImageRef | null;
  /** numeric comes back from pg as a string. */
  duration_seconds: string | null;
  uploaded_by: string | null;
  created_at: Date;
}

export interface MediaItem {
  id: string;
  url: string;
  path: string;
  filename: string;
  mimeType: string;
  /** For optimised images, the largest WebP size; `originalSizeBytes` is what was uploaded. */
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  kind: MediaKind;
  originalSizeBytes: number | null;
  /** Widths of the WebP sizes, smallest first; empty for files served as uploaded. */
  variantWidths: number[];
  blur: string | null;
  poster: ImageRef | null;
  durationSeconds: number | null;
  createdAt: string;
}

// --- Site settings -----------------------------------------------------------

export interface SiteSettingsRow {
  id: number;
  site_name: string;
  logo: ImageRef | null;
  favicon: ImageRef | null;
  contact_email: string;
  contact_phone: string | null;
  address: string | null;
  social_links: SocialLink[];
  seo_title: string;
  seo_description: string;
  og_image: ImageRef | null;
  title_template: string;
  robots_index: boolean;
  twitter_handle: string | null;
  google_site_verification: string | null;
  canonical_url: string | null;
  robots_block_ai: boolean;
  robots_disallow: string[];
  announcement_enabled: boolean;
  announcement_text: string | null;
  announcement_href: string | null;
  updated_at: Date;
}

export type SiteSettings = SiteSettingsValues;

// --- Page content ------------------------------------------------------------

export interface PageContentRow {
  page_key: string;
  content: unknown;
  updated_at: Date;
  updated_by_name?: string | null;
}

// --- Activity log ------------------------------------------------------------

export type ActivityAction =
  | "create"
  | "update"
  | "delete"
  | "archive"
  | "restore"
  | "publish"
  | "unpublish"
  | "reorder"
  | "upload"
  | "status"
  | "role"
  | "password"
  | "assign"
  | "convert"
  | "note"
  | "invite"
  | "suspend"
  | "activate"
  | "deactivate"
  | "pause"
  | "close"
  | "reopen"
  | "download"
  | "permissions"
  | "send"
  | "remind"
  | "duplicate"
  | "payment"
  | "cancel"
  | "respond"
  | "request"
  | "approve"
  | "reject"
  | "whatsapp"
  | "login";

export interface ActivityRow {
  id: string;
  actor_id: string | null;
  actor_email: string;
  actor_type: "staff" | "client";
  action: ActivityAction;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export interface ActivityEntry {
  id: string;
  actorId: string | null;
  actorEmail: string;
  /** Someone on the team, or someone at the client (portal or proposal link). */
  actorType: "staff" | "client";
  action: ActivityAction;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: Date;
}

// --- Notifications -----------------------------------------------------------

export type NotificationType =
  | "enquiry"
  | "application"
  | "lead_assigned"
  | "enquiry_assigned"
  | "follow_up"
  | "proposal"
  | "invoice"
  | "deliverable"
  | "message"
  | "task"
  | "meeting"
  | "interview"
  | "team_request"
  | "system";

export interface NotificationRow {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  read_at: Date | null;
  created_at: Date;
}

/** A notification as the bell shows it; dates are ISO strings because the bell is a client component. */
export interface AdminNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}
