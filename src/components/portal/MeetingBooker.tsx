import { ExternalLink } from "lucide-react";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { MeetingBookerProps } from "@/types/portal";
import { CalBooker } from "./CalBooker";
import { FilterTabs } from "./FilterTabs";

/**
 * Booking a call: pick the project, then choose a time in Cal.com's booker, embedded here and filled in with the
 * client's name and email. Cal.com sends the confirmation and reminders; the booking shows in the list below.
 */
export function MeetingBooker({ booking }: MeetingBookerProps) {
  const { projects, selected } = booking;
  if (!selected) return <p className="px-5 py-4 text-sm text-ink-500">Booking opens once a project is under way.</p>;
  return (
    <div className="grid gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {projects.length > 1 ? (
          <FilterTabs
            label="Project"
            countLabel=""
            tabs={projects.map((project) => ({ label: project.name, href: `/portal/meetings?project=${project.id}`, active: project.id === selected.id, count: 0 }))}
          />
        ) : (
          <p className="text-sm text-ink-600">
            For <span className="font-medium text-ink-950">{selected.name}</span>
          </p>
        )}
        <a href={selected.link} target="_blank" rel="noreferrer" className={cn(buttonClasses("secondary", "sm"), "max-sm:w-full max-sm:justify-center")}>
          Open in a new tab <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>
      <CalBooker key={selected.id} embed={selected.embed} label={`Book a meeting about ${selected.name}`} />
    </div>
  );
}
