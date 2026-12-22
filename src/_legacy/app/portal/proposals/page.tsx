import type { Metadata } from "next";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProposalList } from "@/components/portal/ProposalList";
import { Card } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { listClientProposals } from "@/services/proposals";

export const metadata: Metadata = { title: "Proposals" };

export default async function PortalProposalsPage() {
  const actor = await requirePortalPermission("finance");
  const proposals = await listClientProposals(actor);
  const open = proposals.filter((proposal) => proposal.state === "sent" || proposal.state === "viewed").length;
  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Proposals"
        description={open ? `${open} waiting for your answer.` : "Our proposals to you, and how you answered."}
      />
      <Card>
        <ProposalList proposals={proposals} />
      </Card>
    </div>
  );
}
