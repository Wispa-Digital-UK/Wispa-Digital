import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InvoiceForm } from "@/components/forms/InvoiceForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { listClientOptions } from "@/services/clients";
import { getInvoice } from "@/services/invoices";
import { listPublishedServices } from "@/services/service-catalog";
import { updateInvoiceAction } from "../../actions";

export const metadata: Metadata = { title: "Edit invoice" };

export default async function EditInvoicePage({ params }: PageProps<"/admin/invoices/[id]/edit">) {
  const actor = await requirePermission("invoices:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [invoice, clients, services] = await Promise.all([getInvoice(actor, id), listClientOptions(actor), listPublishedServices()]);
  if (!invoice) notFound();
  // Once money is in, or it is closed, the invoice is final.
  if (invoice.amountPaid > 0 || invoice.status === "paid" || invoice.status === "cancelled") redirect(`/admin/invoices/${id}`);

  return (
    <>
      <AdminPageHeader
        title={`Edit ${invoice.number}`}
        description={invoice.status === "draft" ? invoice.customer.name : "It has been sent: changes show on their link straight away."}
        back={{ href: `/admin/invoices/${id}`, label: invoice.number }}
      />
      <InvoiceForm action={updateInvoiceAction.bind(null, id)} initial={invoice} clients={clients} suggestions={services.map((service) => service.title)} />
    </>
  );
}
