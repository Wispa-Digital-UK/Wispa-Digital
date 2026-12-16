import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Integrations" };

export default async function IntegrationsPage() {
  await requirePermission("integrations:view");
  return <ModulePlaceholder plan={moduleRoadmap.integrations} />;
}
