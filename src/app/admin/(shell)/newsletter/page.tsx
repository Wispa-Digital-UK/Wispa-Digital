import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage() {
  await requirePermission("newsletter:view");
  return <ModulePlaceholder plan={moduleRoadmap.newsletter} />;
}
