import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ClientForm } from "@/components/forms/ClientForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getClient } from "@/services/clients";
import { updateClientAction } from "../../actions";

export const metadata: Metadata = { title: "Edit client" };

export default async function EditClientPage({ params }: PageProps<"/admin/clients/[id]/edit">) {
  const actor = await requirePermission("clients:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const client = await getClient(actor, id);
  if (!client) notFound();

  return (
    <>
      <AdminPageHeader title={`Edit ${client.name}`} description={client.company ?? undefined} back={{ href: `/admin/clients/${id}`, label: client.name }} />
      <ClientForm action={updateClientAction.bind(null, id)} initial={client} />
    </>
  );
}
