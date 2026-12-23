import { BadgeCheck, CalendarClock, Clock, Download } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { deliverableStatusLabels, deliverableStatusTones, fileKindLabels } from "@/config/portal";
import { fileKind } from "@/lib/file-kind";
import { dueLabel, dueSoon } from "@/lib/portal-story";
import { buttonClasses } from "@/lib/ui-classes";
import { cn, formatBytes } from "@/lib/utils";
import type { DeliverableCardProps } from "@/types/portal";
import { DeliverablePreview } from "./DeliverablePreview";
import { DeliverableRequestList } from "./DeliverableRequestList";
import { DeliverableReview } from "./DeliverableReview";
import { DeliverableSteps } from "./DeliverableSteps";
import { MoreChangesButton } from "./MoreChangesButton";

/**
 * One deliverable as a card: a preview on top with its status and file type, then what it is, its three steps, when
 * it was shared, due or approved, and everything the client asked us to change while we work on it. Big Approve and
 * Request changes buttons when it waits for them (it glows), and a way to ask for more changes later: added to work
 * in hand, or on approved work, which goes back into the works.
 */
export function DeliverableCard({ deliverable, showProject, canRespond }: DeliverableCardProps) {
  const { file, status } = deliverable;
  const reviewing = status === "awaiting_approval";
  const approved = status === "approved";
  const yourTurn = reviewing && canRespond;
  const inHand = status === "changes_requested" || status === "in_progress";
  // Changes remembered later: added to work in hand, or asked for on approved work, which sends it back to us.
  const moreChanges = canRespond && (inHand || approved);
  return (
    <li
      className={cn(
        "group @container flex flex-col overflow-hidden rounded-card border bg-card shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-raised",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        yourTurn ? "border-accent-400/50 shadow-glow ring-1 ring-accent-400/25" : "border-line hover:border-ink-300",
      )}
    >
      <div className="relative">
        <DeliverablePreview deliverable={deliverable} />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <Badge tone={deliverableStatusTones[status]} dot className="shadow-soft">
            {deliverableStatusLabels[status]}
          </Badge>
          {file ? (
            <span className="rounded-full bg-paper/75 px-2 py-0.5 text-[11px] font-medium text-ink-700 ring-1 ring-white/10 backdrop-blur">
              {fileKindLabels[fileKind(file.name)]} · {formatBytes(file.size)}
            </span>
          ) : null}
        </div>
        {yourTurn ? (
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-accent-400 px-2.5 py-1 text-[11px] font-semibold text-on-accent shadow-glow">
            <span className="relative flex size-1.5" aria-hidden="true">
              <span className="absolute inset-0 rounded-full bg-on-accent/60 motion-safe:animate-ping" />
              <span className="relative size-1.5 rounded-full bg-on-accent" />
            </span>
            Your turn
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          {showProject ? (
            <Link href={`/portal/projects/${deliverable.projectId}`} className="text-xs font-medium text-accent-700 hover:underline">
              {deliverable.projectName}
            </Link>
          ) : null}
          <h3 className="text-base leading-6 font-semibold text-ink-950">{deliverable.title}</h3>
          {deliverable.description ? <p className="mt-1.5 line-clamp-3 text-[13px] leading-6 whitespace-pre-line text-ink-600">{deliverable.description}</p> : null}
        </div>

        <DeliverableSteps status={status} />

        <ul className="flex flex-wrap gap-2 text-xs">
          {reviewing && deliverable.submittedAt ? (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-1 text-ink-700">
              <Clock className="size-3.5 text-ink-500" aria-hidden="true" /> Shared <LocalTime value={deliverable.submittedAt} format="relative" />
            </li>
          ) : null}
          {deliverable.dueDate && !approved ? (
            <li
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
                dueSoon(deliverable.dueDate) ? "bg-warning-50 font-medium text-warning-700" : "bg-ink-100 text-ink-700",
              )}
            >
              <CalendarClock className="size-3.5" aria-hidden="true" /> {dueLabel(deliverable.dueDate)}
            </li>
          ) : null}
          {approved && deliverable.approvedAt ? (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 font-medium text-success-700">
              <BadgeCheck className="size-3.5" aria-hidden="true" /> Approved <LocalTime value={deliverable.approvedAt} format="date" />
            </li>
          ) : null}
        </ul>

        {inHand ? <DeliverableRequestList deliverable={deliverable} /> : null}

        {file || yourTurn || moreChanges ? (
          <div className="mt-auto grid gap-2 pt-1">
            {yourTurn ? (
              <div className="flex flex-wrap gap-2">
                <DeliverableReview id={deliverable.id} title={deliverable.title} />
              </div>
            ) : null}
            {file ? (
              <a href={`/portal/deliverables/${deliverable.id}/download`} className={cn(buttonClasses(yourTurn ? "ghost" : "secondary", "lg"), "w-full")}>
                <Download aria-hidden="true" /> <span className="min-w-0 truncate">{file.name}</span>
              </a>
            ) : null}
            {moreChanges ? <MoreChangesButton id={deliverable.id} title={deliverable.title} reopen={approved} /> : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}
