import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SiteSettingsForm } from "@/components/forms/SiteSettingsForm";
import { requirePermission } from "@/lib/session";
import { getSiteSettingsForEdit } from "@/services/site-settings";
import { updateSiteSettingsAction } from "./actions";

export const metadata: Metadata = { title: "Site settings" };

export default async function SiteSettingsPage() {
  const actor = await requirePermission("settings:write");
  const settings = await getSiteSettingsForEdit(actor);
  return (
    <>
      <AdminPageHeader title="Site settings" description="Brand, contact details, social links and the announcement bar. SEO lives on its own page." />
      <SiteSettingsForm action={updateSiteSettingsAction} initial={settings} />
    </>
  );
}
