import "server-only";
import { cacheTag } from "next/cache";
import { siteDefaults } from "@/config/site";
import { queryOne, transaction } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import type { SiteSettingsInput } from "@/lib/validations/system";
import { SITE_SETTINGS_TABLE, toSiteSettings, type SiteSettings, type SiteSettingsRow } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { jsonb } from "@/services/shared";
import type { AdminActor } from "@/types/auth";

async function readSettings(): Promise<SiteSettings> {
  const row = await queryOne<SiteSettingsRow>(`select * from ${SITE_SETTINGS_TABLE} where id = 1`);
  return toSiteSettings(row, siteDefaults);
}

/** Public, cached read used by layouts and metadata. */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(cacheTags.settings);
  return readSettings();
}

/** Uncached read for the admin form. */
export async function getSiteSettingsForEdit(_actor: AdminActor): Promise<SiteSettings> {
  return readSettings();
}

export async function updateSiteSettings(actor: AdminActor, input: SiteSettingsInput): Promise<void> {
  assertCan(actor, "settings:write");
  await transaction(async (client) => {
    await client.query(
      `insert into ${SITE_SETTINGS_TABLE} (
         id, site_name, logo, favicon, contact_email, contact_phone, address, social_links,
         seo_title, seo_description, og_image, announcement_enabled, announcement_text, announcement_href, updated_by
       ) values (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       on conflict (id) do update set
         site_name = excluded.site_name, logo = excluded.logo, favicon = excluded.favicon,
         contact_email = excluded.contact_email, contact_phone = excluded.contact_phone, address = excluded.address,
         social_links = excluded.social_links, seo_title = excluded.seo_title, seo_description = excluded.seo_description,
         og_image = excluded.og_image, announcement_enabled = excluded.announcement_enabled,
         announcement_text = excluded.announcement_text, announcement_href = excluded.announcement_href,
         updated_by = excluded.updated_by`,
      [
        input.siteName,
        jsonb(input.logo),
        jsonb(input.favicon),
        input.contactEmail,
        input.contactPhone,
        input.address,
        jsonb(input.socialLinks),
        input.seoTitle,
        input.seoDescription,
        jsonb(input.ogImage),
        input.announcementEnabled,
        input.announcementText,
        input.announcementHref,
        actor.userId,
      ],
    );
    await logActivity(client, actor, { action: "update", entityType: "site_settings", entityId: "1", summary: "Updated site settings" });
  });
}
