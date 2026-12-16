import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Active projects" };

export default async function ProjectsPage() {
  await requirePermission("projects:view");
  return <ModulePlaceholder plan={moduleRoadmap.projects} />;
}
