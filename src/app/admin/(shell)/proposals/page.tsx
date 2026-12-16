import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Proposals" };

export default async function ProposalsPage() {
  await requirePermission("proposals:view");
  return <ModulePlaceholder plan={moduleRoadmap.proposals} />;
}
