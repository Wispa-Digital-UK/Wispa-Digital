import { randomUUID } from "node:crypto";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InterviewWizard } from "@/components/admin/hiring/InterviewWizard";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { LinkButton } from "@/components/ui/LinkButton";
import { Select } from "@/components/ui/Select";
import { atsStages } from "@/config/ats";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { todayIn } from "@/lib/dates";
import { CLOSED_STAGES } from "@/lib/decisions";
import { canSendEmail } from "@/lib/email";
import { applicantHref, bulkInterviewHref, hiringPaths, newInterviewHref } from "@/lib/hiring-links";
import { requirePermission } from "@/lib/session";
import { firstParam } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { listTeamOptions } from "@/services/admin-users";
import { calBooksInterviews } from "@/services/cal-interviews";
import { getInterviewPlan, listSchedulableCandidates } from "@/services/interviews";

export const metadata: Metadata = { title: "Schedule interview" };

export default async function NewInterviewPage({ searchParams }: PageProps<"/admin/hiring/interviews/new">) {
  const actor = await requirePermission("interviews:create");
  const parsed = idSchema.safeParse(firstParam((await searchParams).application));
  if (!parsed.success) {
    // No candidate in the link: ask who, then come back here with them.
    const candidates = await listSchedulableCandidates(actor);
    return (
      <>
        <SectionTabs section="hiring" current={hiringPaths.interviews} />
        <AdminPageHeader title="Schedule interview" description="Pick a shortlisted or interviewing candidate (those in Interviewing come first), then plan the round." back={{ href: hiringPaths.interviews, label: "Interviews" }}
          actions={candidates.length > 1 ? <LinkButton href={bulkInterviewHref} size="sm" variant="secondary">Schedule several at once</LinkButton> : undefined}
        />
        <div className="max-w-2xl rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
          {candidates.length ? (
            <form method="get" action={newInterviewHref} className="grid gap-4 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <FormField label="Candidate" htmlFor="application">
                <Select id="application" name="application" required defaultValue="">
                  <option value="" disabled>
                    Choose a candidate…
                  </option>
                  {candidates.map((candidate) => (
                    <option key={candidate.value} value={candidate.value}>
                      {candidate.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <Button type="submit">
                Continue <ArrowRight aria-hidden="true" />
              </Button>
            </form>
          ) : (
            <EmptyState
              title="Nobody to interview yet"
              description="Shortlist or move a candidate to Interviewing first, then book their interview here."
              action={<LinkButton href={hiringPaths.applicants}>Go to Applicants</LinkButton>}
            />
          )}
        </div>
      </>
    );
  }
  const [plan, team] = await Promise.all([getInterviewPlan(actor, parsed.data), listTeamOptions()]);
  if (!plan) notFound();

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.interviews} />
      <AdminPageHeader
        title={`Schedule an interview with ${plan.candidateName}`}
        description={`${plan.jobTitle} · round ${plan.nextRound}`}
        back={{ href: applicantHref(plan.applicationId), label: plan.candidateName }}
      />
      {CLOSED_STAGES.includes(plan.status) ? (
        <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
          <EmptyState
            title={`${plan.candidateName} isn’t in the running`}
            description={`They are in ${atsStages[plan.status].label}. Move them back before booking an interview.`}
            action={<LinkButton href={applicantHref(plan.applicationId)}>Open their profile</LinkButton>}
          />
        </div>
      ) : (
        <div className="max-w-5xl motion-safe:animate-rise">
          <InterviewWizard plan={plan} team={team} requestKey={randomUUID()} emailReady={canSendEmail()} calBooks={calBooksInterviews()} today={todayIn(DEFAULT_TIME_ZONE)} />
        </div>
      )}
    </>
  );
}
