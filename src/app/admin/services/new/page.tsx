import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ServiceForm } from "@/components/forms/ServiceForm";
import { requireAdmin } from "@/lib/session";
import { createServiceAction } from "../actions";

export const metadata: Metadata = { title: "New service" };

export default async function NewServicePage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader title="New service" back={{ href: "/admin/services", label: "Services" }} />
      <ServiceForm action={createServiceAction} />
    </>
  );
}
