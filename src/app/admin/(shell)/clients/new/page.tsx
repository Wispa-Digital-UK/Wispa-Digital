import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ClientForm } from "@/components/forms/ClientForm";
import { requirePermission } from "@/lib/session";
import { createClientAction } from "../actions";

export const metadata: Metadata = { title: "New client" };

export default async function NewClientPage() {
  await requirePermission("clients:create");
  return (
    <>
      <AdminPageHeader
        title="New client"
        description="For work that didn’t start as a lead. Leads you win become clients with Convert to client."
        back={{ href: "/admin/clients", label: "Clients" }}
      />
      <ClientForm action={createClientAction} />
    </>
  );
}
