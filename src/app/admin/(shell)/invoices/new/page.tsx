import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InvoiceForm } from "@/components/forms/InvoiceForm";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { idSchema } from "@/lib/validations/common";
import { listClientOptions } from "@/services/clients";
import { listPublishedServices } from "@/services/service-catalog";
import { createInvoiceAction } from "../actions";

export const metadata: Metadata = { title: "New invoice" };

/** `?client=<id>` picks the client, e.g. from a client's page. */
export default async function NewInvoicePage({ searchParams }: PageProps<"/admin/invoices/new">) {
  const actor = await requirePermission("invoices:create");
  const params = singleParams(await searchParams);
  const [clients, services] = await Promise.all([listClientOptions(actor), listPublishedServices()]);
  const client = idSchema.safeParse(params.client);

  return (
    <>
      <AdminPageHeader
        title="New invoice"
        description="It’s saved as a draft with the next invoice number. Send it from the next page."
        back={{ href: "/admin/invoices", label: "Invoices" }}
      />
      <InvoiceForm
        action={createInvoiceAction}
        clients={clients}
        suggestions={services.map((service) => service.title)}
        defaultClientId={client.success ? client.data : undefined}
      />
    </>
  );
}
