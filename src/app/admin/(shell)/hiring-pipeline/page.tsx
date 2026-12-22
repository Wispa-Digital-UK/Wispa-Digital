import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Hiring pipeline" };

export default async function HiringPipelinePage() {
  await requirePermission("careers:view");
  return (
    <>
      <SectionTabs section="hiring" current="/admin/hiring-pipeline" />
      <ModulePlaceholder plan={moduleRoadmap.hiringPipeline} />
    </>
  );
}
