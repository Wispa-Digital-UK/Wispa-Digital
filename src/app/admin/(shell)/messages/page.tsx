import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Client messages" };

export default async function MessagesPage() {
  await requirePermission("messages:view");
  return <ModulePlaceholder plan={moduleRoadmap.messages} />;
}
