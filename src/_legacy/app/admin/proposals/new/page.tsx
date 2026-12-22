import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { QuoteBriefCard } from "@/components/admin/inbox/QuoteBriefCard";
import { ProposalForm } from "@/components/forms/ProposalForm";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { idSchema } from "@/lib/validations/common";
import { listPublishedServices } from "@/services/service-catalog";
import { getProjectLink } from "@/services/project-links";
import { listProposalCustomers } from "@/services/proposals";
import { proposalDraftFromEnquiry } from "@/services/quote-requests";
import { createProposalAction } from "../actions";

export const metadata: Metadata = { title: "New proposal" };

/**
 * `?lead=<id>` or `?client=<id>` picks who it is for, e.g. from a lead's "New proposal".
 * `?project=<id>` links it to a project and picks the project's client.
 * `?enquiry=<id>` starts from an enquiry or quote request: customer, title and lines filled in, the brief alongside.
 */
export default async function NewProposalPage({ searchParams }: PageProps<"/admin/proposals/new">) {
  const actor = await requirePermission("proposals:create");
  const params = singleParams(await searchParams);
  const enquiry = idSchema.safeParse(params.enquiry);
  const projectId = idSchema.safeParse(params.project);
  const [customers, services, draft, project] = await Promise.all([
    listProposalCustomers(actor),
    listPublishedServices(),
    enquiry.success && can(actor, "enquiries:view") ? proposalDraftFromEnquiry(actor, enquiry.data) : null,
    projectId.success ? getProjectLink(actor, projectId.data) : null,
  ]);

  const lead = idSchema.safeParse(params.lead);
  const client = idSchema.safeParse(params.client);
  const customer =
    draft?.defaults.customer ??
    (project ? `client:${project.clientId}` : lead.success ? `lead:${lead.data}` : client.success ? `client:${client.data}` : undefined);
  const known = [...customers.leads, ...customers.clients].some((option) => option.value === customer);

  return (
    <>
      <AdminPageHeader
        title="New proposal"
        description={
          project ? `For ${project.name} (${project.clientName}). It’s saved as a draft.` : "It’s saved as a draft. Send it from the next page when it’s ready."
        }
        back={project ? { href: `/admin/projects/${project.id}?tab=proposals`, label: project.name } : { href: "/admin/proposals", label: "Proposals" }}
      />
      <ProposalForm
        action={createProposalAction}
        customers={customers}
        suggestions={services.map((service) => service.title)}
        defaults={{ ...draft?.defaults, customer: known ? customer : undefined, projectId: project?.id }}
        brief={draft ? <QuoteBriefCard enquiry={draft.enquiry} context="proposal" attachments={draft.attachments} /> : undefined}
      />
    </>
  );
}
