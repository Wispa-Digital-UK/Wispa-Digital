import { BadgeCheck, CalendarDays, FileText, Flag, FolderKanban, Mail, MessagesSquare, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { portalUserStatusTones, teammateStatusLabels } from "@/config/portal";
import { activePortalPermissions, portalPermissionLabels } from "@/config/projects";
import { cn } from "@/lib/utils";
import type { PortalPermission } from "@/types/models/projects";
import type { TeamMemberListProps } from "@/types/portal";

const permissionIcons: Record<PortalPermission, LucideIcon> = {
  finance: Wallet,
  approvals: BadgeCheck,
  messages: MessagesSquare,
  milestones: Flag,
  meetings: CalendarDays,
  documents: FileText,
};

const chip = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset";

/**
 * Everyone at the client who can sign in, as cards: their photo or initials, name, role and email, whether they can
 * sign in yet, and what they can use besides the projects everyone sees. The signed-in person's card is marked.
 */
export function TeamMemberList({ members }: TeamMemberListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {members.map((member) => {
        const permissions = activePortalPermissions.filter((permission) => member.permissions.includes(permission));
        return (
          <li
            key={member.email}
            className={cn(
              "relative flex flex-col rounded-card border bg-card p-5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-raised",
              "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
              member.isYou ? "border-accent-400/40 ring-1 ring-accent-400/20" : "border-line hover:border-ink-300",
            )}
          >
            <div className="flex items-start gap-3.5">
              <span className="relative shrink-0">
                <UserAvatar name={member.name} photo={member.photo} className="size-14 text-lg shadow-soft ring-2 ring-card" />
                {member.status === "active" ? (
                  <span className="absolute right-0 bottom-0 size-3.5 rounded-full bg-success-500 ring-[3px] ring-card" aria-hidden="true" />
                ) : null}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold text-ink-950">
                  <span className="truncate">{member.name}</span>
                  {member.isYou ? <span className="shrink-0 rounded-full bg-accent-400/15 px-1.5 py-px text-[10px] font-semibold tracking-wide text-accent-700 uppercase">You</span> : null}
                </p>
                <p className="truncate text-[13px] text-ink-500">{member.jobTitle ?? "Team member"}</p>
                <a href={`mailto:${member.email}`} className="mt-1 inline-flex max-w-full items-center gap-1.5 text-xs text-ink-500 hover:text-accent-700">
                  <Mail className="size-3.5 shrink-0" aria-hidden="true" /> <span className="truncate">{member.email}</span>
                </a>
              </div>
            </div>
            <div className="mt-4 flex flex-1 flex-col gap-3 border-t border-line pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-[0.08em] text-ink-500 uppercase">Can use</p>
                <Badge tone={portalUserStatusTones[member.status]} dot>
                  {teammateStatusLabels[member.status]}
                </Badge>
              </div>
              <ul className="flex flex-wrap gap-1.5">
                <li className={cn(chip, "bg-ink-100 text-ink-700 ring-line")}>
                  <FolderKanban className="size-3" aria-hidden="true" /> Projects
                </li>
                {permissions.map((permission) => {
                  const Icon = permissionIcons[permission];
                  return (
                    <li key={permission} className={cn(chip, "bg-accent-400/10 text-accent-700 ring-accent-400/20")} title={portalPermissionLabels[permission].description}>
                      <Icon className="size-3" aria-hidden="true" /> {portalPermissionLabels[permission].label}
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
