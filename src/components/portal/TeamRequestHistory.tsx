import { Hourglass, MessageCircleWarning } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { teamRelationshipLabels, teamRequestStatusLabels, teamRequestStatusTones } from "@/config/portal";
import { cn } from "@/lib/utils";
import { ShowMoreList } from "@/components/ui/ShowMoreList";
import type { TeamRequestHistoryProps } from "@/types/portal";
import { RequestMemberButton } from "./RequestMemberButton";

/**
 * The people this client asked to add, as cards: who, when, and where it stands. One waiting says how long it usually
 * takes; one turned down gives the team's reason and a button to ask again with the same details.
 */
export function TeamRequestHistory({ requests, remaining, limit }: TeamRequestHistoryProps) {
  return (
    <ShowMoreList
      as="ol"
      noun="requests"
      initial={4}
      className="grid gap-3 lg:grid-cols-2"
      items={requests.map((request) => {
        const waiting = request.status === "pending";
        return (
          <li key={request.id} className={cn("rounded-card border bg-card p-5 shadow-soft", waiting ? "border-warning-600/30" : "border-line")}>
            <div className="flex items-start gap-3.5">
              <UserAvatar name={request.name} photo={null} className={cn("size-11 text-sm", !waiting && "opacity-70 grayscale")} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink-950">
                  {request.name}
                  <span className="font-normal text-ink-500"> · {request.jobTitle ?? teamRelationshipLabels[request.relationship]}</span>
                </p>
                <p className="truncate text-xs text-ink-500">
                  {request.email} · Asked <LocalTime value={request.createdAt} format="relative" />
                </p>
              </div>
              <Badge tone={teamRequestStatusTones[request.status]} dot>
                {teamRequestStatusLabels[request.status]}
              </Badge>
            </div>
            {waiting ? (
              <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-warning-50 px-3.5 py-2.5 text-[13px] leading-5 text-warning-700">
                <Hourglass className="mt-0.5 size-4 shrink-0 motion-safe:animate-pulse" aria-hidden="true" />
                We&rsquo;re checking this request. It&rsquo;s usually decided within one working day, and you&rsquo;ll get an email either way.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-50 px-3.5 py-3 ring-1 ring-line ring-inset">
                <p className="flex min-w-0 flex-1 items-start gap-2.5 text-[13px] leading-5 text-ink-700">
                  <MessageCircleWarning className="mt-0.5 size-4 shrink-0 text-ink-500" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-ink-900">Why: </span>
                    {request.reason ?? "The team didn't give a reason. Send us a message if you'd like to know more."}
                  </span>
                </p>
                <RequestMemberButton remaining={remaining} limit={limit} again={request} />
              </div>
            )}
          </li>
        );
      })}
    />
  );
}
