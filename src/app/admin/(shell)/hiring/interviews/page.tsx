import { CalendarDays, CalendarPlus, List } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { AwaitingInterviewList } from "@/components/admin/hiring/AwaitingInterviewList";
import { InterviewCalendar } from "@/components/admin/hiring/InterviewCalendar";
import { InterviewFilterBar } from "@/components/admin/hiring/InterviewFilterBar";
import { InterviewTable } from "@/components/admin/hiring/InterviewTable";
import { ViewToggle } from "@/components/admin/hiring/ViewToggle";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { interviewViews } from "@/config/hiring";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { todayIn } from "@/lib/dates";
import { hiringPaths, interviewsHref, newInterviewHref } from "@/lib/hiring-links";
import { addDays, weekStart } from "@/lib/interviews";
import { can } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { interviewFiltersSchema } from "@/lib/validations/hiring";
import { listTeamOptions } from "@/services/admin-users";
import { listDepartmentFilterOptions } from "@/services/departments";
import { countInterviews, listAwaitingInterview, listInterviews, listInterviewWeek } from "@/services/interviews";
import { getBillingSender } from "@/services/site-settings";
import { INTERVIEW_VIEWS } from "@/types/models/hiring";

export const metadata: Metadata = { title: "Interviews" };

/**
 * Every interview for the team with Interviews access; for anyone else, the interviews they sit on. A list by tab
 * (upcoming, today, awaiting confirmation, feedback due, completed, cancelled) or a week's calendar. Above it, the
 * candidates moved to Interviewing who have nothing booked yet.
 */
export default async function InterviewsPage({ searchParams }: PageProps<"/admin/hiring/interviews">) {
  const actor = await requireAdmin();
  const filters = interviewFiltersSchema.parse(singleParams(await searchParams));
  const everyone = can(actor, "interviews:view");
  const calendar = filters.layout === "calendar";
  const seesQueue = everyone && can(actor, "applicants:view");
  const canSchedule = can(actor, "interviews:create");
  const [counts, interviews, week, departments, team, awaiting, sender] = await Promise.all([
    countInterviews(actor, filters),
    calendar ? Promise.resolve([]) : listInterviews(actor, filters),
    calendar ? listInterviewWeek(actor, filters) : Promise.resolve(null),
    listDepartmentFilterOptions(),
    everyone ? listTeamOptions() : Promise.resolve([]),
    seesQueue ? listAwaitingInterview(actor, filters) : Promise.resolve([]),
    getBillingSender(),
  ]);
  const start = weekStart(filters.week ?? todayIn(DEFAULT_TIME_ZONE));

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.interviews} />
      <AdminPageHeader
        title={everyone ? "Interviews" : "My interviews"}
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description={
          everyone
            ? "Every round with every candidate. Anyone moved to Interviewing without one booked waits at the top."
            : "The interviews you sit on. Open one to see the candidate and leave your feedback."
        }
        stats={[
          { label: "coming up", value: counts.upcoming },
          { label: "awaiting confirmation", value: counts.awaiting, tone: counts.awaiting ? "warning" : "neutral" },
          { label: "feedback due", value: counts.feedback, tone: counts.feedback ? "warning" : "neutral" },
          ...(seesQueue ? [{ label: "waiting to be booked", value: awaiting.length, tone: awaiting.length ? ("warning" as const) : ("neutral" as const) }] : []),
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSchedule ? (
              <LinkButton href={newInterviewHref} size="sm">
                <CalendarPlus aria-hidden="true" /> Schedule interview
              </LinkButton>
            ) : null}
            <ViewToggle
              label="Interview view"
              current={filters.layout}
              options={[
                { value: "list", label: "List", href: interviewsHref({ ...filters, layout: "list", week: undefined }), icon: List },
                { value: "calendar", label: "Calendar", href: interviewsHref({ ...filters, layout: "calendar" }), icon: CalendarDays },
              ]}
            />
          </div>
        }
      />
      <div className="grid gap-5">
        {awaiting.length ? (
          <AwaitingInterviewList candidates={awaiting} canSchedule={canSchedule} canContact={can(actor, "applicants:edit")} company={sender.name} sender={actor.name} />
        ) : null}
        <InterviewFilterBar filters={filters} departments={departments} interviewers={team} resetHref={interviewsHref({ view: filters.view, layout: filters.layout, week: filters.week })} />
        {week ? (
          <InterviewCalendar
            week={week}
            previousHref={interviewsHref({ ...filters, week: addDays(start, -7) })}
            nextHref={interviewsHref({ ...filters, week: addDays(start, 7) })}
            todayHref={interviewsHref({ ...filters, week: undefined })}
          />
        ) : (
          <section aria-label="Interviews" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
            <InterviewTable
              interviews={interviews}
              title={interviewViews[filters.view].label}
              filters={
                <FilterTabs
                  label="Interview tabs"
                  tabs={INTERVIEW_VIEWS.map((view) => ({
                    label: `${interviewViews[view].label} · ${counts[view]}`,
                    href: interviewsHref({ ...filters, view }),
                    active: filters.view === view,
                  }))}
                />
              }
              empty={<EmptyState title={interviewViews[filters.view].label} description={interviewViews[filters.view].empty} />}
            />
          </section>
        )}
      </div>
    </>
  );
}
