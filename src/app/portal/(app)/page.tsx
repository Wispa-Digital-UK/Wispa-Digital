import { CalendarClock, FileCheck2, FolderKanban, Gauge } from "lucide-react";
import type { Metadata } from "next";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { PortalActivityList } from "@/components/portal/PortalActivityList";
import { PortalAlerts } from "@/components/portal/PortalAlerts";
import { ProgressBar } from "@/components/portal/ProgressBar";
import { ProjectProgressList } from "@/components/portal/ProjectProgressList";
import { Card, CardHeader } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { formatDate } from "@/lib/dates";
import { getPortalOverview } from "@/services/portal";

export const metadata: Metadata = { title: "Overview" };

export default async function PortalOverviewPage() {
  const actor = await requireClientSession();
  const overview = await getPortalOverview(actor);
  const firstName = actor.name.split(/\s+/)[0] || actor.name;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink-950">Hello, {firstName}</h1>
        <p className="mt-1 text-sm text-ink-500">Here&rsquo;s where your work with us stands today.</p>
      </div>

      <PortalAlerts alerts={overview.alerts} />

      <div className={portalCan(actor, "approvals") ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-4" : "grid gap-4 sm:grid-cols-3"}>
        <StatCard label="Active projects" value={overview.activeProjects} href="/portal/projects" icon={FolderKanban} tone="teal" />
        <StatCard
          label="Average progress"
          value={overview.avgProgress}
          suffix="%"
          href="/portal/projects"
          icon={Gauge}
          tone="violet"
          note={overview.activeProjects ? "Across projects in progress" : "No projects in progress"}
          footer={<ProgressBar value={overview.avgProgress} label="Average progress" />}
        />
        <StatCard
          label="Next deadline"
          value={0}
          display={overview.nextDeadline ? formatDate(overview.nextDeadline.date) : "None"}
          href="/portal/projects"
          icon={CalendarClock}
          tone="rose"
          note={overview.nextDeadline?.label ?? "Nothing due"}
        />
        {portalCan(actor, "approvals") ? (
          <StatCard
            label="Waiting on you"
            value={overview.awaitingApproval}
            href="/portal/deliverables"
            icon={FileCheck2}
            tone="sun"
            note={overview.awaitingApproval ? "Deliverables to review" : "Nothing to review"}
            attention={overview.awaitingApproval > 0}
          />
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Projects" description="Progress on your projects." />
          <ProjectProgressList projects={overview.projects} />
        </Card>
        <Card>
          <CardHeader title="Recent activity" description="The latest on your account." />
          <PortalActivityList events={overview.activity} />
        </Card>
      </div>
    </div>
  );
}
