import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Hiring pipeline" };

export default async function HiringPipelinePage() {
  await requirePermission("careers:view");
  return <ModulePlaceholder plan={moduleRoadmap.hiringPipeline} />;
}
