import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "FAQs" };

export default async function FAQsPage() {
  await requirePermission("content:view");
  return <ModulePlaceholder plan={moduleRoadmap.faqs} />;
}
