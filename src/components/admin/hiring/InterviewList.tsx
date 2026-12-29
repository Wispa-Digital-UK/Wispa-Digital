import { ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { InterviewPlaceIcon } from "@/components/admin/hiring/InterviewPlaceIcon";
import { InterviewStatusBadges } from "@/components/admin/hiring/InterviewStatusBadges";
import { LocalTime } from "@/components/ui/LocalTime";
import { interviewTypes, meetingProviders } from "@/config/hiring";
import { interviewHref } from "@/lib/hiring-links";
import { namesList } from "@/lib/interviews";
import type { InterviewListProps } from "@/types/hiring";

/** A candidate's interviews, newest first: round, when, where, who, and how far feedback has got. */
export function InterviewList({ interviews, empty }: InterviewListProps) {
  if (!interviews.length) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ul className="grid gap-2">
      {interviews.map((interview) => {
        const submitted = interview.participants.filter((person) => person.submitted).length;
        return (
          <li key={interview.id}>
            <Link
              href={interviewHref(interview.id)}
              className="group flex items-start gap-3 rounded-xl p-3.5 ring-1 ring-line transition-colors duration-150 ring-inset hover:bg-ink-950/[0.03]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-sm font-semibold text-amber-700 dark:text-amber-300" aria-hidden="true">
                R{interview.round}
              </span>
              <span className="grid min-w-0 flex-1 gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-ink-950">{interview.title}</span>
                  <span className="text-xs text-ink-500">{interviewTypes[interview.type]}</span>
                </span>
                <span className="text-xs text-ink-600">
                  <LocalTime value={interview.startsAt} format="weekdayDateTime" withZone />
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500 [&_svg]:size-3.5">
                  <span className="inline-flex items-center gap-1">
                    <InterviewPlaceIcon provider={interview.provider} />
                    {meetingProviders[interview.provider].label}
                  </span>
                  {interview.participants.length ? (
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <Users aria-hidden="true" />
                      <span className="truncate">{namesList(interview.participants.map((person) => person.name))}</span>
                    </span>
                  ) : null}
                  {interview.status !== "cancelled" && interview.status !== "no_show" && interview.participants.length ? (
                    <span>
                      Feedback {submitted}/{interview.participants.length}
                    </span>
                  ) : null}
                </span>
                <InterviewStatusBadges interview={interview} />
              </span>
              <ChevronRight className="mt-3 size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
