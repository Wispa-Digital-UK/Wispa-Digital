import { Printer } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BillingDocument } from "@/components/billing/BillingDocument";
import { ProposalViewBeacon } from "@/components/billing/ProposalViewBeacon";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProposalAnswer } from "@/components/portal/ProposalAnswer";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { proposalStateLabels, proposalStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { requirePortalPermission } from "@/lib/portal-auth";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDate, formatDateTime } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getClientProposal } from "@/services/proposals";
import { getBillingSender } from "@/services/site-settings";

export const metadata: Metadata = { title: "Proposal" };

/** One of the client's proposals: the document, and accept or decline while it's open. Anyone else's is a 404. */
export default async function PortalProposalPage({ params }: PageProps<"/portal/proposals/[id]">) {
  const [actor, { id }] = await Promise.all([requirePortalPermission("finance"), params]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound();
  const [proposal, sender] = await Promise.all([getClientProposal(actor, parsed.data), getBillingSender()]);
  if (!proposal) notFound();

  const open = proposal.state === "sent" || proposal.state === "viewed";
  const closed = proposal.state === "accepted" || proposal.state === "rejected" || proposal.state === "expired";

  return (
    <div className="space-y-6">
      {proposal.status === "sent" ? <ProposalViewBeacon token={proposal.publicToken} /> : null}
      <PortalPageHeader
        title={proposal.title}
        description={`Proposal ${proposal.number}`}
        back={{ href: "/portal/proposals", label: "Proposals" }}
        badge={
          <Badge tone={open ? "accent" : proposalStateTones[proposal.state]} dot>
            {open ? "Waiting for you" : proposalStateLabels[proposal.state]}
          </Badge>
        }
        actions={
          <a href={`/proposal/${proposal.publicToken}`} target="_blank" rel="noopener" className={buttonClasses("secondary")}>
            <Printer aria-hidden="true" /> Print or save as PDF
          </a>
        }
      />

      <Card>
        <CardHeader title={open ? "Happy to go ahead?" : "Your answer"} />
        <CardBody className="space-y-4 text-sm leading-6 text-ink-600">
          {open ? (
            <>
              <p>
                Accept to book the work for <span className="font-medium text-ink-950">{formatPounds(proposal.total)}</span>, or decline and tell us why. It&rsquo;s
                open until {formatDate(proposal.validUntil)}.
              </p>
              <ProposalAnswer id={proposal.id} total={formatPounds(proposal.total)} />
            </>
          ) : proposal.state === "accepted" ? (
            <p>You accepted this proposal on {formatDateTime(proposal.respondedAt)}. Thank you! We&rsquo;ll be in touch about next steps.</p>
          ) : proposal.state === "rejected" ? (
            <p>You declined this proposal on {formatDateTime(proposal.respondedAt)}. Thanks for letting us know.</p>
          ) : (
            <p>
              This proposal expired on {formatDate(proposal.validUntil)}. Send us a message or email{" "}
              <a href={`mailto:${sender.email}`} className="font-medium text-accent-700 hover:underline">
                {sender.email}
              </a>{" "}
              for an updated one.
            </p>
          )}
          {proposal.responseNote && !open ? <p className="rounded-xl bg-paper px-4 py-3 text-ink-700 ring-1 ring-line ring-inset">Your note: {proposal.responseNote}</p> : null}
        </CardBody>
      </Card>

      <BillingDocument
        heading="Proposal"
        number={proposal.number}
        title={proposal.title}
        sender={sender}
        customer={proposal.customer}
        dates={[
          { label: "Date", value: proposal.sentAt ?? proposal.validUntil },
          { label: "Valid until", value: proposal.validUntil },
        ]}
        items={proposal.items}
        totals={proposal.totals}
        notes={proposal.notes}
        terms={proposal.terms}
        stamp={closed ? { label: proposalStateLabels[proposal.state], tone: proposalStateTones[proposal.state] } : null}
      />
    </div>
  );
}
