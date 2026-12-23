import { CheckCircle2, FileText, Flag, PencilLine, Sparkles, Upload } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { ShowMoreList } from "@/components/ui/ShowMoreList";
import { eventSentence } from "@/lib/portal-story";
import { cn } from "@/lib/utils";
import type { PortalEventKind } from "@/types/models/portal";
import type { PortalActivityListProps } from "@/types/portal";

const looks: Record<PortalEventKind, { icon: typeof Flag; tone: string }> = {
  deliverable_ready: { icon: Sparkles, tone: "bg-accent-500/10 text-accent-600" },
  deliverable_approved: { icon: CheckCircle2, tone: "bg-success-50 text-success-600" },
  changes_requested: { icon: PencilLine, tone: "bg-warning-50 text-warning-700" },
  milestone_done: { icon: Flag, tone: "bg-success-50 text-success-600" },
  document_shared: { icon: FileText, tone: "bg-accent-500/10 text-accent-600" },
  document_shared_by_you: { icon: Upload, tone: "bg-ink-100 text-ink-600" },
};

/** What happened lately, newest first, each as a plain sentence with when it happened; `initial` of them, then a button. */
export function PortalActivityList({ events, showProject = false, initial }: PortalActivityListProps) {
  if (!events.length) {
    return <EmptyState title="Nothing here yet" description="As the work moves along, you'll see each step here." />;
  }
  return (
    <div className="px-5 py-4">
      <ShowMoreList
        as="ol"
        noun="updates"
        initial={initial ?? events.length}
        className="space-y-4"
        items={events.map((event, index) => {
          const { icon: Icon, tone } = looks[event.kind];
          return (
            <li key={`${event.kind}-${event.at}-${index}`} className="flex gap-3">
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tone)} aria-hidden="true">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] leading-5 text-ink-950">{eventSentence(event)}</p>
                <p className="mt-0.5 text-xs text-ink-500">
                  {showProject ? (
                    <>
                      <Link href={`/portal/projects/${event.projectId}`} className="font-medium text-accent-700 hover:underline">
                        {event.projectName}
                      </Link>
                      {" · "}
                    </>
                  ) : null}
                  <LocalTime value={event.at} format="relative" />
                </p>
              </div>
            </li>
          );
        })}
      />
    </div>
  );
}
