import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { proposalStateLabels, proposalStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { ProposalListProps } from "@/types/portal";

/** The client's proposals, those waiting for an answer first. Each opens its own page. */
export function ProposalList({ proposals }: ProposalListProps) {
  if (proposals.length === 0) {
    return <EmptyState title="No proposals yet" description="Proposals we send you show here for you to read and answer." />;
  }
  return (
    <ul className="divide-y divide-line">
      {proposals.map((proposal) => {
        const open = proposal.state === "sent" || proposal.state === "viewed";
        return (
          <li key={proposal.id}>
            <Link href={`/portal/proposals/${proposal.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors duration-150 hover:bg-paper/60">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-[14px] font-semibold text-ink-950">{proposal.title}</p>
                <p className="text-xs text-ink-500">
                  {proposal.number}
                  {proposal.sentAt ? ` · Sent ${formatDate(proposal.sentAt)}` : ""}
                  {open ? ` · Open until ${formatDate(proposal.validUntil)}` : proposal.respondedAt ? ` · Answered ${formatDate(proposal.respondedAt)}` : ""}
                </p>
              </div>
              <p className="text-[14px] font-semibold text-ink-950 tabular-nums">{formatPounds(proposal.total)}</p>
              <Badge tone={open ? "accent" : proposalStateTones[proposal.state]} dot>
                {open ? "Waiting for you" : proposalStateLabels[proposal.state]}
              </Badge>
              <ArrowUpRight className="size-4 text-ink-300 transition-colors group-hover:text-ink-600" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
