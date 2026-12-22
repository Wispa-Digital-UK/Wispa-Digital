import { Badge } from "@/components/ui/Badge";
import { portalUserStatusTones, teammateStatusLabels } from "@/config/portal";
import { initials } from "@/lib/text";
import type { TeamMemberListProps } from "@/types/portal";

/** Everyone at the client who can sign in to this portal. */
export function TeamMemberList({ members }: TeamMemberListProps) {
  return (
    <ul className="divide-y divide-line">
      {members.map((member) => (
        <li key={member.email} className="flex items-center gap-3 px-5 py-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-500/10 text-xs font-semibold text-accent-700" aria-hidden="true">
            {initials(member.name) || "?"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink-950">
              {member.name}
              {member.isYou ? <span className="font-normal text-ink-500"> (you)</span> : null}
            </span>
            <span className="block truncate text-xs text-ink-500">{[member.jobTitle, member.email].filter(Boolean).join(" · ")}</span>
          </span>
          <Badge tone={portalUserStatusTones[member.status]} dot>
            {teammateStatusLabels[member.status]}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
