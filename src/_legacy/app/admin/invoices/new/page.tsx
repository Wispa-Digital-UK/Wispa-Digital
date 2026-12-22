import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InvoiceForm } from "@/components/forms/InvoiceForm";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { idSchema } from "@/lib/validations/common";
import { listClientOptions } from "@/services/clients";
import { getProjectLink } from "@/services/project-links";
import { listPublishedServices } from "@/services/service-catalog";
import { createInvoiceAction } from "../actions";

export const metadata: Metadata = { title: "New invoice" };

/** `?client=<id>` picks the client, e.g. from a client's page; `?project=<id>` links it to a project and picks its client. */
export default async function NewInvoicePage({ searchParams }: PageProps<"/admin/invoices/new">) {
  const actor = await requirePermission("invoices:create");
  const params = singleParams(await searchParams);
  const projectId = idSchema.safeParse(params.project);
  const [clients, services, project] = await Promise.all([
    listClientOptions(actor),
    listPublishedServices(),
    projectId.success ? getProjectLink(actor, projectId.data) : null,
  ]);
  const client = idSchema.safeParse(params.client);

  return (
    <>
      <AdminPageHeader
        title="New invoice"
        description={
          project
            ? `For ${project.name} (${project.clientName}). It’s saved as a draft with the next invoice number.`
            : "It’s saved as a draft with the next invoice number. Send it from the next page."
        }
        back={project ? { href: `/admin/projects/${project.id}?tab=invoices`, label: project.name } : { href: "/admin/invoices", label: "Invoices" }}
      />
      <InvoiceForm
        action={createInvoiceAction}
        clients={clients}
        suggestions={services.map((service) => service.title)}
        defaultClientId={project?.clientId ?? (client.success ? client.data : undefined)}
        defaultProjectId={project?.id}
      />
    </>
  );
}
