import { Copy, FileText, Pencil, Send, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { BillingStatusCard } from "@/components/admin/billing/BillingStatusCard";
import { CopyLinkField } from "@/components/admin/billing/CopyLinkField";
import { DateList } from "@/components/admin/billing/DateList";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { ActionButton } from "@/components/admin/row-actions";
import { BillingDocument } from "@/components/billing/BillingDocument";
import { PrintButton } from "@/components/billing/PrintButton";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { proposalStateHints, proposalStateLabels, proposalStateTones } from "@/config/billing";
import { proposalLink } from "@/lib/billing-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { idSchema } from "@/lib/validations/common";
import { listEmails } from "@/services/emails";
import { getProposalDetail } from "@/services/proposals";
import { getBillingSender } from "@/services/site-settings";
import { deleteProposalAction, duplicateProposalAction, invoiceFromProposalAction, sendProposalAction } from "../actions";

export const metadata: Metadata = { title: "Proposal" };

export default async function ProposalPage({ params }: PageProps<"/admin/proposals/[id]">) {
  const actor = await requirePermission("proposals:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [detail, sender, emails] = await Promise.all([getProposalDetail(actor, id), getBillingSender(), listEmails(actor, { kind: "proposal", id }, 10)]);
  if (!detail) notFound();
  const { proposal, activity } = detail;

  const canEdit = can(actor, "proposals:edit");
  const answered = proposal.status === "accepted" || proposal.status === "rejected";
  const canSend = canEdit && !answered && proposal.state !== "expired";
  const stamp = answered || proposal.state === "expired" ? { label: proposalStateLabels[proposal.state], tone: proposalStateTones[proposal.state] } : null;

  return (
    <>
      <div className="print:hidden">
        <AdminPageHeader
          title={proposal.number}
          description={proposal.title}
          back={{ href: "/admin/proposals", label: "Proposals" }}
          actions={
            <>
              <PrintButton />
              {canEdit && !answered ? (
                <Link href={`/admin/proposals/${id}/edit`} className={buttonClasses("secondary")}>
                  <Pencil aria-hidden="true" /> Edit
                </Link>
              ) : null}
              {canSend ? (
                <ActionButton action={sendProposalAction.bind(null, id)} variant="primary" size="md">
                  <Send aria-hidden="true" /> {proposal.status === "draft" ? "Send to customer" : "Send again"}
                </ActionButton>
              ) : null}
            </>
          }
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] print:block">
        <BillingDocument
          heading="Proposal"
          number={proposal.number}
          title={proposal.title}
          sender={sender}
          customer={proposal.customer}
          dates={[
            { label: "Date", value: proposal.sentAt ?? proposal.createdAt },
            { label: "Valid until", value: proposal.validUntil },
          ]}
          items={proposal.items}
          totals={proposal.totals}
          notes={proposal.notes}
          terms={proposal.terms}
          stamp={stamp}
        />

        <aside className="grid gap-4 print:hidden" aria-label="About this proposal">
          <BillingStatusCard label={proposalStateLabels[proposal.state]} tone={proposalStateTones[proposal.state]} hint={proposalStateHints[proposal.state]}>
            {proposal.responseNote ? (
              <blockquote className="rounded-lg bg-ink-950/[0.03] px-3 py-2 text-sm text-ink-700 ring-1 ring-line ring-inset">“{proposal.responseNote}”</blockquote>
            ) : null}
            <DateList
              dates={[
                { label: "Sent", value: proposal.sentAt },
                { label: "Opened", value: proposal.viewedAt },
                { label: proposal.status === "rejected" ? "Declined" : "Accepted", value: proposal.respondedAt },
              ]}
            />
          </BillingStatusCard>

          {proposal.status === "accepted" ? (
            <Card>
              <CardHeader title="Next step" description="Bill the work from this proposal." />
              <CardBody>
                {proposal.invoiceId ? (
                  <Link href={`/admin/invoices/${proposal.invoiceId}`} className={buttonClasses("secondary", "md", "w-full")}>
                    <FileText aria-hidden="true" /> View the invoice
                  </Link>
                ) : can(actor, "invoices:create") ? (
                  <ActionButton action={invoiceFromProposalAction.bind(null, id)} variant="primary" size="md" className="w-full">
                    <FileText aria-hidden="true" /> Create invoice
                  </ActionButton>
                ) : (
                  <p className="text-sm text-ink-500">Ask someone who can create invoices.</p>
                )}
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Customer link" description="They read it, and accept or decline, here. No sign-in needed." />
            <CardBody>
              {proposal.status === "draft" ? (
                <p className="text-sm text-ink-500">The link starts working once you send the proposal.</p>
              ) : (
                <CopyLinkField link={proposalLink(proposal.publicToken)} label="Proposal link" hint="Share it by email or WhatsApp. Anyone with it can see the proposal." />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="For" />
            <CardBody className="space-y-2 text-sm">
              <p className="font-medium text-ink-950">{proposal.customer.name}</p>
              {proposal.customer.email ? <p className="text-ink-600">{proposal.customer.email}</p> : <p className="text-ink-500">No email address: send the link yourself.</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {proposal.clientId && can(actor, "clients:view") ? (
                  <Link href={`/admin/clients/${proposal.clientId}`} className={buttonClasses("secondary", "sm")}>
                    Open client
                  </Link>
                ) : null}
                {proposal.leadId && can(actor, "leads:view") ? (
                  <Link href={`/admin/leads?open=${proposal.leadId}`} className={buttonClasses("secondary", "sm")}>
                    Open lead
                  </Link>
                ) : null}
              </div>
            </CardBody>
          </Card>

          {can(actor, "proposals:create") || can(actor, "proposals:delete") ? (
            <Card>
              <CardBody className="flex flex-wrap gap-2">
                {can(actor, "proposals:create") ? (
                  <ActionButton action={duplicateProposalAction.bind(null, id)} size="sm">
                    <Copy aria-hidden="true" /> Duplicate
                  </ActionButton>
                ) : null}
                {can(actor, "proposals:delete") ? (
                  <ActionButton
                    action={deleteProposalAction.bind(null, id)}
                    size="sm"
                    variant="ghost"
                    redirectTo="/admin/proposals"
                    confirm={{
                      title: `Delete ${proposal.number}?`,
                      body: proposal.status === "draft" ? "The draft is removed for good." : "The customer’s link stops working, and the proposal is removed for good.",
                      confirmLabel: "Delete",
                    }}
                  >
                    <Trash2 aria-hidden="true" /> Delete
                  </ActionButton>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {emails.length ? (
            <Card>
              <CardHeader title="Emails" description="Sent from the admin, newest first" />
              <CardBody>
                <EmailHistory emails={emails} />
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <ActivityTimeline entries={activity} empty="Nothing has happened yet." />
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
