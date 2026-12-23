import { Send, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import { PortalHero } from "@/components/portal/PortalHero";
import { PortalSection } from "@/components/portal/PortalSection";
import { RequestMemberButton } from "@/components/portal/RequestMemberButton";
import { SeatMeter } from "@/components/portal/SeatMeter";
import { TeamApprovalSteps } from "@/components/portal/TeamApprovalSteps";
import { TeamMemberList } from "@/components/portal/TeamMemberList";
import { TeamRequestHistory } from "@/components/portal/TeamRequestHistory";
import { requireClientSession } from "@/lib/portal-auth";
import { getClientTeam } from "@/services/team-requests";

export const metadata: Metadata = { title: "Team" };

/** Who at the client can use the portal: the places used, the people and what each can use, requests and their answers. */
export default async function PortalTeamPage() {
  const actor = await requireClientSession();
  const team = await getClientTeam(actor);
  const waiting = team.requests.filter((request) => request.status === "pending").length;
  const remaining = team.limit - team.used;

  return (
    <div className="space-y-8">
      <PortalHero
        icon={UsersRound}
        eyebrow="Team"
        title={`Your people at ${actor.clientName}`}
        description="Everyone here can sign in and follow your projects. Need someone else on board? Ask and we'll set them up."
        actions={<RequestMemberButton remaining={remaining} limit={team.limit} />}
      >
        <SeatMeter members={team.members.length} waiting={waiting} limit={team.limit} />
      </PortalHero>

      <PortalSection id="members" icon={UsersRound} title="Members" description="Who can sign in, and what each person can use." count={team.members.length}>
        <TeamMemberList members={team.members} />
      </PortalSection>

      {team.requests.length ? (
        <PortalSection id="requests" icon={Send} tone="warning" title="Requests" description="People you asked us to add, and what we decided." count={team.requests.length}>
          <TeamRequestHistory requests={team.requests} remaining={remaining} limit={team.limit} />
        </PortalSection>
      ) : null}

      <section aria-labelledby="how-it-works" className="space-y-3">
        <h2 id="how-it-works" className="font-display text-lg font-semibold text-ink-950">
          How adding someone works
        </h2>
        <TeamApprovalSteps />
      </section>
    </div>
  );
}
