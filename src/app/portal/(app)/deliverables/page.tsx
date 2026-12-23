import type { Metadata } from "next";
import { DeliverableList } from "@/components/portal/DeliverableList";
import { FilterTabs } from "@/components/portal/FilterTabs";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card, CardHeader } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { singleParams } from "@/lib/url";
import { listPortalDeliverables } from "@/services/portal";
import type { FilterTab } from "@/types/portal";

export const metadata: Metadata = { title: "Deliverables" };

/** Everything we hand over, in three parts: waiting for the client's review, in the works, approved. `?project=` narrows it to one project. */
export default async function PortalDeliverablesPage({ searchParams }: PageProps<"/portal/deliverables">) {
  const [actor, query] = await Promise.all([requireClientSession(), searchParams]);
  const all = await listPortalDeliverables(actor);
  const canApprove = portalCan(actor, "approvals");
  const projects = [...new Map(all.map((item) => [item.projectId, item.projectName])).entries()];
  const picked = projects.some(([id]) => id === singleParams(query).project) ? singleParams(query).project : null;
  const shown = picked ? all.filter((item) => item.projectId === picked) : all;

  const waiting = shown.filter((item) => item.status === "awaiting_approval");
  const working = shown.filter((item) => item.status === "in_progress" || item.status === "changes_requested");
  const approved = shown.filter((item) => item.status === "approved");
  const waitingIn = (projectId: string | null) => all.filter((item) => item.status === "awaiting_approval" && (!projectId || item.projectId === projectId)).length;
  const tabs: FilterTab[] = [
    { label: "All projects", href: "/portal/deliverables", active: !picked, count: canApprove ? waitingIn(null) : 0 },
    ...projects.map(([id, name]) => ({ label: name, href: `/portal/deliverables?project=${id}`, active: picked === id, count: canApprove ? waitingIn(id) : 0 })),
  ];

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Deliverables"
        description={
          waiting.length && canApprove
            ? `${waiting.length === 1 ? "One piece of work is" : `${waiting.length} pieces of work are`} ready for your review. Approve it, or tell us what to change.`
            : "Everything we make for you, from first drafts to the finished work."
        }
      />
      {projects.length > 1 ? <FilterTabs tabs={tabs} label="Deliverables by project" countLabel=" to review" /> : null}

      {shown.length ? (
        <>
          {waiting.length ? (
            <Card className="border-accent-400/40 ring-1 ring-accent-400/20">
              <CardHeader
                title={canApprove ? "Waiting for your review" : "Ready for review"}
                description={canApprove ? "Have a look, then approve it or tell us what to change." : "Someone at your company with approval rights can sign these off."}
              />
              <DeliverableList deliverables={waiting} showProject={!picked} canRespond={canApprove} />
            </Card>
          ) : null}
          {working.length ? (
            <Card>
              <CardHeader title="In the works" description="What we're making now, including anything you asked us to change." />
              <DeliverableList deliverables={working} showProject={!picked} canRespond={false} />
            </Card>
          ) : null}
          {approved.length ? (
            <Card>
              <CardHeader title="Approved" description="Signed off by you, ready to download any time." />
              <DeliverableList deliverables={approved} showProject={!picked} canRespond={false} />
            </Card>
          ) : null}
        </>
      ) : (
        <Card>
          <EmptyState title="Nothing to review yet" description="When we share work with you, it shows here and you can approve it or ask for changes in a click." />
        </Card>
      )}
    </div>
  );
}
