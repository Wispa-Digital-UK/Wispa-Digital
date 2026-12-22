import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  await requirePermission("campaigns:view");
  return (
    <>
      <SectionTabs section="marketing" current="/admin/campaigns" />
      <ModulePlaceholder plan={moduleRoadmap.campaigns} />
    </>
  );
}
