import { Download } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { deliverableStatusLabels, deliverableStatusTones } from "@/config/portal";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDate } from "@/lib/dates";
import { cn, formatBytes } from "@/lib/utils";
import type { DeliverableListProps } from "@/types/portal";
import { DeliverableReview } from "./DeliverableReview";
import { LocalTime } from "@/components/ui/LocalTime";

/** Deliverables: what each is, where it stands, its file, and Approve or Request changes when it's ready for review. */
export function DeliverableList({ deliverables, showProject = false, canRespond }: DeliverableListProps) {
  if (deliverables.length === 0) {
    return <EmptyState title="No deliverables yet" description="What we hand over shows here, ready for you to review." />;
  }
  return (
    <ul className="divide-y divide-line">
      {deliverables.map((deliverable) => (
        <li key={deliverable.id} className="space-y-3 px-5 py-4">
          <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
            <div className="min-w-0 flex-1">
              {showProject ? (
                <Link href={`/portal/projects/${deliverable.projectId}`} className="text-xs font-medium text-accent-700 hover:underline">
                  {deliverable.projectName}
                </Link>
              ) : null}
              <p className="text-[14px] font-semibold text-ink-950">{deliverable.title}</p>
              {deliverable.description ? <p className="mt-1 text-[13px] leading-6 text-ink-600">{deliverable.description}</p> : null}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <Badge tone={deliverableStatusTones[deliverable.status]} dot>
                {deliverableStatusLabels[deliverable.status]}
              </Badge>
              {deliverable.dueDate ? <span className="text-xs text-ink-500">Due {formatDate(deliverable.dueDate)}</span> : null}
            </div>
          </div>

          {deliverable.status === "changes_requested" && deliverable.clientNote ? (
            <p className="rounded-xl bg-warning-50 px-3.5 py-2.5 text-[13px] leading-6 text-warning-700">
              <span className="font-semibold">Your notes{deliverable.respondedAt ? <>, <LocalTime value={deliverable.respondedAt} format="date" /></> : ""}:</span> {deliverable.clientNote}
            </p>
          ) : null}

          {deliverable.file || deliverable.status === "awaiting_approval" ? (
            <div className="flex flex-wrap items-center gap-2">
              {deliverable.file ? (
                <a href={`/portal/deliverables/${deliverable.id}/download`} className={cn(buttonClasses("secondary", "sm"), "max-w-full")}>
                  <Download aria-hidden="true" /> <span className="min-w-0 truncate">{deliverable.file.name}</span>
                  <span className="shrink-0 text-ink-500">{formatBytes(deliverable.file.size)}</span>
                </a>
              ) : null}
              {deliverable.status === "awaiting_approval" && canRespond ? <DeliverableReview id={deliverable.id} title={deliverable.title} /> : null}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
