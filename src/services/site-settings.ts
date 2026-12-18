import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { siteDefaults } from "@/config/site";
import { queryOne, transaction } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { SITE_SETTINGS_TABLE, toSiteSettings } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { jsonb } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { SiteSettings, SiteSettingsRow } from "@/types/models/system";
import type { BillingSender } from "@/types/services";
import type { SiteSettingsInput } from "@/types/validations";

async function readSettings(): Promise<SiteSettings> {
  const row = await queryOne<SiteSettingsRow>(`select * from ${SITE_SETTINGS_TABLE} where id = 1`);
  return toSiteSettings(row, siteDefaults);
}

/** Public, cached read used by layouts and metadata. */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(cacheTags.settings);
  cacheLife("max");
  return readSettings();
}

/** Who proposals and invoices are from: the business name and contact details from Site settings. */
export async function getBillingSender(): Promise<BillingSender> {
  const settings = await getSiteSettings();
  return {
    name: settings.siteName,
    email: settings.contactEmail,
    phone: settings.contactPhone || null,
    address: settings.address || null,
  };
}

/** Uncached read for the admin form. */
export async function getSiteSettingsForEdit(_actor: AdminActor): Promise<SiteSettings> {
  return readSettings();
}

export async function updateSiteSettings(actor: AdminActor, input: SiteSettingsInput): Promise<void> {
  assertCan(actor, "settings:edit");
  await transaction(async (client) => {
    await client.query(
      `insert into ${SITE_SETTINGS_TABLE} (
         id, site_name, logo, favicon, contact_email, contact_phone, address, social_links,
         announcement_enabled, announcement_text, announcement_href, updated_by
       ) values (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (id) do update set
         site_name = excluded.site_name, logo = excluded.logo, favicon = excluded.favicon,
         contact_email = excluded.contact_email, contact_phone = excluded.contact_phone, address = excluded.address,
         social_links = excluded.social_links, announcement_enabled = excluded.announcement_enabled,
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
        input.announcementEnabled,
        input.announcementText,
        input.announcementHref,
        actor.userId,
      ],
    );
    await logActivity(client, actor, { action: "update", entityType: "site_settings", entityId: "1", summary: "Updated site settings" });
  });
}
