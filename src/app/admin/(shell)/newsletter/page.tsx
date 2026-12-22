import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage() {
  await requirePermission("newsletter:view");
  return (
    <>
      <SectionTabs section="marketing" current="/admin/newsletter" />
      <ModulePlaceholder plan={moduleRoadmap.newsletter} />
    </>
  );
}
