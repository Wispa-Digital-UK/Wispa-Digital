import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { NextMeetingCard } from "@/components/portal/NextMeetingCard";
import { NextStepsCard } from "@/components/portal/NextStepsCard";
import { PortalActivityList } from "@/components/portal/PortalActivityList";
import { ProjectCards } from "@/components/portal/ProjectCards";
import { QuickActions } from "@/components/portal/QuickActions";
import { Card, CardHeader } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { getPortalOverview } from "@/services/portal";

export const metadata: Metadata = { title: "Overview" };

export default async function PortalOverviewPage() {
  const actor = await requireClientSession();
  const overview = await getPortalOverview(actor);
  const firstName = actor.name.split(/\s+/)[0] || actor.name;
  const showMeetings = portalCan(actor, "meetings");
  const projectOptions = overview.projects.filter((item) => item.status !== "completed").map((item) => ({ value: item.id, label: item.name }));
  const actions = { canMessage: portalCan(actor, "messages"), canShare: portalCan(actor, "documents"), canMeet: showMeetings };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink-950">Hello, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-ink-500">Here&rsquo;s where your work with us stands today.</p>
      </div>

      <div className={showMeetings ? "grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : undefined}>
        <NextStepsCard steps={overview.nextSteps} />
        {showMeetings ? <NextMeetingCard meeting={overview.nextMeeting} showProject /> : null}
      </div>

      {projectOptions.length ? (
        <section aria-labelledby="quick-actions" className="space-y-3">
          <div>
            <h2 id="quick-actions" className="font-display text-lg font-semibold text-ink-950">
              How can we help?
            </h2>
            <p className="text-[13px] text-ink-500">Something new in mind, a file for us, or a question: send it from here, with notes and files.</p>
          </div>
          <QuickActions projects={projectOptions} {...actions} />
        </section>
      ) : null}

      <section aria-labelledby="your-projects" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="your-projects" className="font-display text-lg font-semibold text-ink-950">
            Your projects
          </h2>
          {overview.projects.length ? (
            <Link href="/portal/projects" className="inline-flex min-h-10 items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline">
              All projects <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        <ProjectCards projects={overview.projects} />
      </section>

      <Card>
        <CardHeader title="Recent activity" description="The latest on your projects." />
        <PortalActivityList events={overview.activity} showProject initial={4} />
      </Card>
    </div>
  );
}
