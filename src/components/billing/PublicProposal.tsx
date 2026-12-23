import { notFound } from "next/navigation";
import { BillingDocument } from "@/components/billing/BillingDocument";
import { PrintButton } from "@/components/billing/PrintButton";
import { ProposalResponse } from "@/components/billing/ProposalResponse";
import { ProposalViewBeacon } from "@/components/billing/ProposalViewBeacon";
import { RateLimited } from "@/components/billing/RateLimited";
import { proposalStateLabels, proposalStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { formatDate } from "@/lib/dates";
import { publicTokenSchema } from "@/lib/validations/billing";
import { getPublicProposal } from "@/services/proposals";
import { getBillingSender } from "@/services/site-settings";
import type { PublicDocumentProps } from "@/types/billing";
import { LocalTime } from "@/components/ui/LocalTime";

/** A proposal as its customer sees it from the link: the document, and accept or decline while it's open. */
export async function PublicProposal({ params }: PublicDocumentProps) {
  const { token } = await params;
  const parsed = publicTokenSchema.safeParse(token);
  if (!parsed.success) notFound();
  if (!takeToken(`proposal-page:${hashIp(await clientIp())}`, 60, 60_000)) return <RateLimited />;
  const [proposal, sender] = await Promise.all([getPublicProposal(parsed.data), getBillingSender()]);
  if (!proposal) notFound();

  const open = proposal.state === "sent" || proposal.state === "viewed";
  const closed = proposal.state === "accepted" || proposal.state === "rejected" || proposal.state === "expired";

  return (
    <>
      <h1 className="sr-only">
        Proposal {proposal.number} from {sender.name}
      </h1>
      {proposal.status === "sent" ? <ProposalViewBeacon token={parsed.data} /> : null}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-slate-600">
          From <span className="font-semibold text-slate-900">{sender.name}</span>
        </p>
        <PrintButton />
      </div>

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
        stamp={closed ? { label: proposalStateLabels[proposal.state], tone: proposalStateTones[proposal.state] } : null}
      />

      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:p-8 print:hidden" aria-label="Your answer">
        {open ? (
          <>
            <h2 className="mb-1 text-lg font-semibold text-slate-950">Happy to go ahead?</h2>
            <p className="mb-5 text-[15px] text-slate-600">
              Accept to book the work, or decline and tell us why. It’s open until {formatDate(proposal.validUntil)}.
            </p>
            <ProposalResponse token={parsed.data} total={formatPounds(proposal.totals.total)} />
          </>
        ) : proposal.state === "accepted" ? (
          <p className="text-[15px] text-slate-700">
            You accepted this proposal on <LocalTime value={proposal.respondedAt} />. Thank you! We’ll be in touch about next steps.
          </p>
        ) : proposal.state === "rejected" ? (
          <p className="text-[15px] text-slate-700">You declined this proposal on <LocalTime value={proposal.respondedAt} />. Thanks for letting us know.</p>
        ) : (
          <p className="text-[15px] text-slate-700">
            This proposal expired on {formatDate(proposal.validUntil)}. Email{" "}
            <a href={`mailto:${sender.email}`} className="font-medium text-cyan-700 underline">
              {sender.email}
            </a>{" "}
            for an updated one.
          </p>
        )}
      </section>
    </>
  );
}
