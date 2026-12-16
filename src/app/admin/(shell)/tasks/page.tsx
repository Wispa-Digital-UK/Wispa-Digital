import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage() {
  await requirePermission("tasks:view");
  return <ModulePlaceholder plan={moduleRoadmap.tasks} />;
}
