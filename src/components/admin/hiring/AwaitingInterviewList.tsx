import { CalendarPlus, CalendarRange } from "lucide-react";
import Link from "next/link";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { WhatsAppButton } from "@/components/admin/hiring/WhatsAppButton";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/LinkButton";
import { LocalTime } from "@/components/ui/LocalTime";
import { applicantHref, bulkInterviewHref, scheduleInterviewHref } from "@/lib/hiring-links";
import { initials } from "@/lib/text";
import { whatsappCountryFor, whatsappMessage, whatsappValues } from "@/lib/whatsapp";
import type { AwaitingInterviewListProps } from "@/types/hiring";

/**
 * Candidates moved to Interviewing with nothing booked, longest wait first. Scheduling opens the wizard, whose last
 * step emails the invitation; WhatsApp opens a chat to agree a time first.
 */
export function AwaitingInterviewList({ candidates, canSchedule, canContact, company, sender }: AwaitingInterviewListProps) {
  return (
    <Card className="motion-safe:animate-rise">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            Waiting for an interview
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-amber-400/15 px-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {candidates.length}
            </span>
          </span>
        }
        description="In the Interviewing stage with no interview booked. Book their next round, or move them on."
        actions={
          canSchedule && candidates.length > 1 ? (
            <LinkButton href={bulkInterviewHref} size="sm" variant="secondary">
              <CalendarRange aria-hidden="true" /> Schedule several at once
            </LinkButton>
          ) : undefined
        }
      />
      <CardBody className="p-0">
        <ul className="divide-y divide-line">
          {candidates.map((candidate) => (
            <li key={candidate.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5 sm:flex-nowrap">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-sm font-semibold text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              >
                {initials(candidate.name) || "?"}
              </span>
              <div className="grid min-w-0 flex-1 gap-1">
                <Link href={applicantHref(candidate.id)} className="truncate text-sm font-medium text-ink-950 hover:text-accent-700 hover:underline">
                  {candidate.name}
                </Link>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
                  <span className="truncate">{candidate.jobTitle}</span>
                  {candidate.departmentName ? <DepartmentChip name={candidate.departmentName} color={candidate.departmentColor ?? "slate"} /> : null}
                  <span>
                    Interviewing since <LocalTime value={candidate.waitingSince} format="date" />
                  </span>
                  <span>· round {candidate.roundsDone + 1} next</span>
                  {candidate.phone ? null : <span>· no phone given</span>}
                </span>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {canContact && candidate.phone ? (
                  <WhatsAppButton
                    applicationId={candidate.id}
                    name={candidate.name}
                    phone={candidate.phone}
                    country={whatsappCountryFor(candidate.jobLocation)}
                    message={whatsappMessage("awaiting", whatsappValues(candidate, company, sender))}
                    variant="ghost"
                  />
                ) : null}
                {canSchedule ? (
                  <LinkButton href={scheduleInterviewHref(candidate.id)} size="sm">
                    <CalendarPlus aria-hidden="true" /> Schedule interview
                  </LinkButton>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
