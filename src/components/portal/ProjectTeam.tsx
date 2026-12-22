import { EmptyState } from "@/components/ui/EmptyState";
import { initials } from "@/lib/text";
import type { ProjectTeamProps } from "@/types/portal";

/** Who works on the project: a name and a role each. */
export function ProjectTeam({ team }: ProjectTeamProps) {
  if (team.length === 0) return <EmptyState title="Team to be confirmed" description="You'll see who's working on this project here." />;
  return (
    <ul className="space-y-3 px-5 py-4">
      {team.map((member) => (
        <li key={`${member.name}-${member.role}`} className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-accent-400 to-sun-400 text-xs font-semibold text-on-accent" aria-hidden="true">
            {initials(member.name) || "W"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-ink-950">{member.name}</p>
            <p className="truncate text-xs text-ink-500">{member.role}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
