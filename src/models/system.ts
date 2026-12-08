import type { SiteSettingsValues } from "@/config/site";
import type { AdminRole } from "@/types/auth";
import type { ImageRef, SocialLink } from "@/types/content";

export const USERS_TABLE = "users";
export const ADMINS_TABLE = "admins";
export const MEDIA_TABLE = "media";
export const SITE_SETTINGS_TABLE = "site_settings";
export const PAGE_CONTENT_TABLE = "page_content";
export const ACTIVITY_LOG_TABLE = "activity_log";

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

export const toAdminUser = (row: AdminUserRow): AdminUser => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  createdAt: row.created_at,
  lastSeenAt: row.last_seen_at,
});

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

export const toMediaItem = (row: MediaRow): MediaItem => ({
  id: row.id,
  url: row.url,
  path: row.path,
  filename: row.filename,
  mimeType: row.mime_type,
  sizeBytes: row.size_bytes,
  width: row.width,
  height: row.height,
  alt: row.alt,
  // ISO string: media items are passed to client components.
  createdAt: row.created_at.toISOString(),
});

export const mediaToImageRef = (item: MediaItem): ImageRef => ({
  src: item.url,
  alt: item.alt,
  width: item.width,
  height: item.height,
  mediaId: item.id,
});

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
  announcement_enabled: boolean;
  announcement_text: string | null;
  announcement_href: string | null;
  updated_at: Date;
}

export type SiteSettings = SiteSettingsValues;

/** Empty DB values fall back to config defaults so the site never renders blanks. */
export const toSiteSettings = (row: SiteSettingsRow | null, defaults: SiteSettingsValues): SiteSettings => {
  if (!row) return defaults;
  return {
    siteName: row.site_name || defaults.siteName,
    logo: row.logo,
    favicon: row.favicon,
    contactEmail: row.contact_email || defaults.contactEmail,
    contactPhone: row.contact_phone ?? "",
    address: row.address ?? "",
    socialLinks: row.social_links ?? [],
    seoTitle: row.seo_title || defaults.seoTitle,
    seoDescription: row.seo_description || defaults.seoDescription,
    ogImage: row.og_image,
    announcementEnabled: row.announcement_enabled,
    announcementText: row.announcement_text ?? "",
    announcementHref: row.announcement_href ?? "",
  };
};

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

export const toActivityEntry = (row: ActivityRow): ActivityEntry => ({
  id: String(row.id),
  actorEmail: row.actor_email,
  action: row.action,
  entityType: row.entity_type,
  entityId: row.entity_id,
  summary: row.summary,
  createdAt: row.created_at,
});
