import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ProposalForm } from "@/components/forms/ProposalForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { listPublishedServices } from "@/services/service-catalog";
import { getProposal, listProposalCustomers } from "@/services/proposals";
import { updateProposalAction } from "../../actions";

export const metadata: Metadata = { title: "Edit proposal" };

export default async function EditProposalPage({ params }: PageProps<"/admin/proposals/[id]/edit">) {
  const actor = await requirePermission("proposals:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [proposal, customers, services] = await Promise.all([getProposal(actor, id), listProposalCustomers(actor), listPublishedServices()]);
  if (!proposal) notFound();
  // Answered proposals are final: their page offers Duplicate instead.
  if (proposal.status === "accepted" || proposal.status === "rejected") redirect(`/admin/proposals/${id}`);

  // A lead that has since become a client is still picked by its lead.
  const linked = proposal.leadId ? `lead:${proposal.leadId}` : null;
  const withLead =
    linked && !customers.leads.some((option) => option.value === linked)
      ? { ...customers, leads: [{ value: linked, label: proposal.customer.name }, ...customers.leads] }
      : customers;

  return (
    <>
      <AdminPageHeader
        title={`Edit ${proposal.number}`}
        description={proposal.status === "draft" ? proposal.title : "It has been sent: changes show on their link straight away."}
        back={{ href: `/admin/proposals/${id}`, label: proposal.number }}
      />
      <ProposalForm
        action={updateProposalAction.bind(null, id)}
        initial={proposal}
        customers={withLead}
        suggestions={services.map((service) => service.title)}
        defaults={{}}
      />
    </>
  );
}
