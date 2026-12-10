import type { AdminRole } from "@/types/auth";
import type { SiteSettingsValues } from "@/types/config";
import type { ImageRef, SocialLink } from "@/types/content";

// --- Admin users -------------------------------------------------------------

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  created_at: Date;
  last_seen_at: Date | null;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  createdAt: Date;
  lastSeenAt: Date | null;
}

// --- Media -------------------------------------------------------------------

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
  uploaded_by: string | null;
  created_at: Date;
}

export interface MediaItem {
  id: string;
  url: string;
  path: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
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
  | "publish"
  | "unpublish"
  | "reorder"
  | "upload"
  | "status"
  | "role"
  | "password";

export interface ActivityRow {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: ActivityAction;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export interface ActivityEntry {
  id: string;
  actorEmail: string;
  action: ActivityAction;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: Date;
}
