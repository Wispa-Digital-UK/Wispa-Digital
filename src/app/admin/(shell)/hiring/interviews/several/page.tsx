import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BulkInterviewForm } from "@/components/admin/hiring/BulkInterviewForm";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { todayIn } from "@/lib/dates";
import { canSendEmail } from "@/lib/email";
import { hiringPaths } from "@/lib/hiring-links";
import { requirePermission } from "@/lib/session";
import { listTeamOptions } from "@/services/admin-users";
import { calBooksInterviews } from "@/services/cal-interviews";
import { getBulkInterviewPlan } from "@/services/interviews";

export const metadata: Metadata = { title: "Schedule several interviews" };

/** One day of interviews for several candidates, booked together. */
export default async function SeveralInterviewsPage() {
  const actor = await requirePermission("interviews:create");
  const [plan, team] = await Promise.all([getBulkInterviewPlan(actor), listTeamOptions()]);
  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.interviews} />
      <AdminPageHeader
        title="Schedule several interviews"
        description="One day, the same interviewers, a separate time and invitation for each candidate."
        back={{ href: hiringPaths.interviews, label: "Interviews" }}
      />
      {plan.candidates.length ? (
        <div className="max-w-5xl motion-safe:animate-rise">
          <BulkInterviewForm plan={plan} team={team} emailReady={canSendEmail()} calBooks={calBooksInterviews()} today={todayIn(DEFAULT_TIME_ZONE)} />
        </div>
      ) : (
        <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
          <EmptyState
            title="Nobody is waiting for an interview"
            description="Shortlisted and interviewing candidates with no interview booked show up here."
            action={<LinkButton href={hiringPaths.applicants}>Go to Applicants</LinkButton>}
          />
        </div>
      )}
    </>
  );
}
