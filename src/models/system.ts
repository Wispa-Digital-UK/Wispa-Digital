import type { SiteSettingsValues } from "@/types/config";
import type { ImageRef, VideoRef } from "@/types/content";
import type {
  ActivityEntry,
  ActivityRow,
  AdminUser,
  AdminUserRow,
  AdminNotification,
  MediaItem,
  MediaRow,
  NotificationRow,
  SiteSettings,
  SiteSettingsRow,
} from "@/types/models/system";

export const USERS_TABLE = "users";
export const ADMINS_TABLE = "admins";
export const MEDIA_TABLE = "media";
export const SITE_SETTINGS_TABLE = "site_settings";
export const PAGE_CONTENT_TABLE = "page_content";
export const ACTIVITY_LOG_TABLE = "activity_log";
export const ROLE_PERMISSIONS_TABLE = "role_permissions";
export const ADMIN_INVITES_TABLE = "admin_invites";
export const NOTIFICATIONS_TABLE = "notifications";

// --- Admin users -------------------------------------------------------------

export const toAdminUser = (row: AdminUserRow): AdminUser => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  status: row.status,
  createdAt: row.created_at,
  invitedAt: row.invited_at,
  lastLoginAt: row.last_login_at,
  lastSeenAt: row.last_seen_at,
  inviteExpiresAt: row.invite_expires_at,
  inviteExpired: row.invite_expired,
});

// --- Media -------------------------------------------------------------------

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
  kind: row.kind,
  originalSizeBytes: row.original_size_bytes,
  variantWidths: row.variants.map((variant) => variant.width).sort((a, b) => a - b),
  blur: row.blur_data_url,
  poster: row.poster,
  durationSeconds: row.duration_seconds === null ? null : Number(row.duration_seconds),
  // ISO string: media items are passed to client components.
  createdAt: row.created_at.toISOString(),
});

export const mediaToImageRef = (item: MediaItem): ImageRef => ({
  src: item.url,
  alt: item.alt,
  width: item.width,
  height: item.height,
  mediaId: item.id,
  blur: item.blur,
});

/** A library video as a field value; its alt text doubles as the title. */
export const mediaToVideoRef = (item: MediaItem): VideoRef => ({
  src: item.url,
  title: item.alt || item.filename.replace(/\.[^.]+$/, ""),
  poster: item.poster,
  width: item.width,
  height: item.height,
  mediaId: item.id,
});

// --- Site settings -----------------------------------------------------------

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
    titleTemplate: row.title_template?.includes("%s") ? row.title_template : defaults.titleTemplate,
    robotsIndex: row.robots_index ?? defaults.robotsIndex,
    twitterHandle: row.twitter_handle ?? "",
    googleSiteVerification: row.google_site_verification ?? "",
    canonicalUrl: row.canonical_url ?? "",
    robotsBlockAi: row.robots_block_ai ?? false,
    robotsDisallow: row.robots_disallow ?? [],
    announcementEnabled: row.announcement_enabled,
    announcementText: row.announcement_text ?? "",
    announcementHref: row.announcement_href ?? "",
  };
};

// --- Activity log ------------------------------------------------------------

export const toActivityEntry = (row: ActivityRow): ActivityEntry => ({
  id: String(row.id),
  actorId: row.actor_id,
  actorEmail: row.actor_email,
  actorType: row.actor_type ?? "staff",
  action: row.action,
  entityType: row.entity_type,
  entityId: row.entity_id,
  summary: row.summary,
  createdAt: row.created_at,
});

// --- Notifications -----------------------------------------------------------

export const toNotification = (row: NotificationRow): AdminNotification => ({
  id: row.id,
  type: row.type,
  title: row.title,
  message: row.message,
  link: row.link,
  read: row.read_at !== null,
  createdAt: row.created_at.toISOString(),
});
