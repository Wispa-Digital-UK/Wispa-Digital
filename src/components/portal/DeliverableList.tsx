import { Download, Paperclip } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { deliverableStatusLabels, deliverableStatusTones } from "@/config/portal";
import { dueLabel, dueSoon } from "@/lib/portal-story";
import { buttonClasses } from "@/lib/ui-classes";
import { cn, formatBytes } from "@/lib/utils";
import type { DeliverableListProps } from "@/types/portal";
import { DeliverablePreview } from "./DeliverablePreview";
import { DeliverableReview } from "./DeliverableReview";

/**
 * Deliverables: a preview, what each is, where it stands (approved with its date), its file, and big Approve and
 * Request changes buttons when it's ready for review. A request for changes shows the client's notes and file.
 */
export function DeliverableList({ deliverables, showProject = false, canRespond }: DeliverableListProps) {
  if (deliverables.length === 0) {
    return <EmptyState title="No deliverables yet" description="When we share work with you, it shows here, ready for you to review." />;
  }
  return (
    <ul className="divide-y divide-line">
      {deliverables.map((deliverable) => {
        const reviewing = deliverable.status === "awaiting_approval";
        const approved = deliverable.status === "approved";
        return (
          <li key={deliverable.id} className="flex gap-4 px-5 py-5">
            <DeliverablePreview deliverable={deliverable} />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <div className="min-w-48 flex-1">
                  {showProject ? (
                    <Link href={`/portal/projects/${deliverable.projectId}`} className="text-xs font-medium text-accent-700 hover:underline">
                      {deliverable.projectName}
                    </Link>
                  ) : null}
                  <p className="text-[15px] font-semibold text-ink-950">{deliverable.title}</p>
                  {deliverable.description ? <p className="mt-1 text-[13px] leading-6 whitespace-pre-line text-ink-600">{deliverable.description}</p> : null}
                  {reviewing && deliverable.submittedAt ? (
                    <p className="mt-1 text-xs text-ink-500">
                      Shared with you <LocalTime value={deliverable.submittedAt} format="relative" />
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Badge tone={deliverableStatusTones[deliverable.status]} dot>
                    {approved && deliverable.approvedAt ? (
                      <>
                        Approved <LocalTime value={deliverable.approvedAt} format="date" />
                      </>
                    ) : (
                      deliverableStatusLabels[deliverable.status]
                    )}
                  </Badge>
                  {deliverable.dueDate && !approved ? (
                    <span className={cn("text-xs", dueSoon(deliverable.dueDate) ? "font-medium text-warning-700" : "text-ink-500")}>{dueLabel(deliverable.dueDate)}</span>
                  ) : null}
                </div>
              </div>

              {deliverable.status === "changes_requested" && (deliverable.clientNote || deliverable.yourFile) ? (
                <div className="space-y-2 rounded-xl bg-warning-50 px-3.5 py-2.5 text-[13px] leading-6 text-warning-700">
                  {deliverable.clientNote ? (
                    <p>
                      <span className="font-semibold">
                        Your notes{deliverable.respondedAt ? <>, <LocalTime value={deliverable.respondedAt} format="date" /></> : ""}:
                      </span>{" "}
                      {deliverable.clientNote}
                    </p>
                  ) : null}
                  {deliverable.yourFile ? (
                    <a href={`/portal/deliverables/${deliverable.id}/download?file=yours`} className="inline-flex max-w-full items-center gap-1.5 font-medium hover:underline">
                      <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 truncate">{deliverable.yourFile.name}</span>
                      <span className="shrink-0 opacity-75">{formatBytes(deliverable.yourFile.size)}</span>
                    </a>
                  ) : null}
                </div>
              ) : null}

              {deliverable.file || (reviewing && canRespond) ? (
                <div className="flex flex-wrap items-center gap-2">
                  {reviewing && canRespond ? <DeliverableReview id={deliverable.id} title={deliverable.title} /> : null}
                  {deliverable.file ? (
                    <a href={`/portal/deliverables/${deliverable.id}/download`} className={cn(buttonClasses(reviewing ? "ghost" : "secondary"), "max-w-full")}>
                      <Download aria-hidden="true" /> <span className="min-w-0 truncate">{deliverable.file.name}</span>
                      <span className="shrink-0 text-ink-500">{formatBytes(deliverable.file.size)}</span>
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
