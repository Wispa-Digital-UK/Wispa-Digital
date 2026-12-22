import type { Metadata } from "next";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { RequestMemberButton } from "@/components/portal/RequestMemberButton";
import { TeamMemberList } from "@/components/portal/TeamMemberList";
import { TeamRequestHistory } from "@/components/portal/TeamRequestHistory";
import { Card, CardHeader } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { getClientTeam } from "@/services/team-requests";

export const metadata: Metadata = { title: "Team" };

export default async function PortalTeamPage() {
  const actor = await requireClientSession();
  const team = await getClientTeam(actor);

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Team"
        description={`Who at ${actor.clientName} can use this portal. ${team.used} of ${team.limit} places used.`}
        actions={<RequestMemberButton remaining={team.limit - team.used} limit={team.limit} />}
      />
      <Card className="overflow-hidden">
        <CardHeader title="Members" description="Everyone here can sign in and see your projects." />
        <TeamMemberList members={team.members} />
      </Card>
      {team.requests.length ? (
        <Card className="overflow-hidden">
          <CardHeader title="Requests" description="People you asked us to add, and what we decided." />
          <TeamRequestHistory requests={team.requests} />
        </Card>
      ) : null}
    </div>
  );
}
