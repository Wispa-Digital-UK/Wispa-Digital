import { Badge } from "@/components/ui/Badge";
import { teamRelationshipLabels, teamRequestStatusLabels, teamRequestStatusTones } from "@/config/portal";
import type { TeamRequestHistoryProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** The people this client asked to add, and what the team decided. */
export function TeamRequestHistory({ requests }: TeamRequestHistoryProps) {
  return (
    <ul className="divide-y divide-line">
      {requests.map((request) => (
        <li key={request.id} className="grid gap-1.5 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink-950">
              {request.name}
              <span className="font-normal text-ink-500"> · {request.jobTitle ?? teamRelationshipLabels[request.relationship]}</span>
            </p>
            <Badge tone={teamRequestStatusTones[request.status]} dot>
              {teamRequestStatusLabels[request.status]}
            </Badge>
          </div>
          <p className="text-xs text-ink-500">
            {request.email} · Asked <LocalTime value={request.createdAt} format="date" />
          </p>
          {request.reason ? <p className="text-xs text-ink-700">Reason: {request.reason}</p> : null}
        </li>
      ))}
    </ul>
  );
}
