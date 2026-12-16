import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";
import { moduleRoadmap } from "@/config/roadmap";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Invoices and payments" };

export default async function InvoicesPage() {
  await requirePermission("invoices:view");
  return <ModulePlaceholder plan={moduleRoadmap.invoices} />;
}
