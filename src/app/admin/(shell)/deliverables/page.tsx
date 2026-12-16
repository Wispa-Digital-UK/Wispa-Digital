import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Deliverables" };

export default async function DeliverablesPage() {
  await requirePermission("deliverables:view");
  return <ModulePlaceholder plan={moduleRoadmap.deliverables} />;
}
