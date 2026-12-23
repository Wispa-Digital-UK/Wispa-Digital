import { BadgeCheck, Eye, Hammer, PackageOpen } from "lucide-react";
import type { Metadata } from "next";
import { DeliverableList } from "@/components/portal/DeliverableList";
import { DeliverableSummary } from "@/components/portal/DeliverableSummary";
import { FilterTabs } from "@/components/portal/FilterTabs";
import { PortalHero } from "@/components/portal/PortalHero";
import { PortalSection } from "@/components/portal/PortalSection";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { newestApproved } from "@/lib/portal-story";
import { singleParams } from "@/lib/url";
import { listPortalDeliverables } from "@/services/portal";
import type { FilterTab } from "@/types/portal";

export const metadata: Metadata = { title: "Deliverables" };

/**
 * Everything we hand over: a banner with the three counts, then cards in three parts (waiting for the client's
 * review, in the works, approved). `?project=` narrows it to one project.
 */
export default async function PortalDeliverablesPage({ searchParams }: PageProps<"/portal/deliverables">) {
  const [actor, query] = await Promise.all([requireClientSession(), searchParams]);
  const all = await listPortalDeliverables(actor);
  const canApprove = portalCan(actor, "approvals");
  const projects = [...new Map(all.map((item) => [item.projectId, item.projectName])).entries()];
  const picked = projects.some(([id]) => id === singleParams(query).project) ? singleParams(query).project : null;
  const shown = picked ? all.filter((item) => item.projectId === picked) : all;

  const waiting = shown.filter((item) => item.status === "awaiting_approval");
  const working = shown.filter((item) => item.status === "in_progress" || item.status === "changes_requested");
  const approved = newestApproved(shown);
  const waitingIn = (projectId: string | null) => all.filter((item) => item.status === "awaiting_approval" && (!projectId || item.projectId === projectId)).length;
  const tabs: FilterTab[] = [
    { label: "All projects", href: "/portal/deliverables", active: !picked, count: canApprove ? waitingIn(null) : 0 },
    ...projects.map(([id, name]) => ({ label: name, href: `/portal/deliverables?project=${id}`, active: picked === id, count: canApprove ? waitingIn(id) : 0 })),
  ];

  const title =
    waiting.length && canApprove
      ? `${waiting.length === 1 ? "One piece of work is" : `${waiting.length} pieces of work are`} ready for you`
      : working.length
        ? "We're making your next pieces"
        : "Your work, all in one place";

  return (
    <div className="space-y-8">
      <PortalHero
        icon={PackageOpen}
        eyebrow="Deliverables"
        title={title}
        description={
          waiting.length && canApprove
            ? "Have a look, then approve it or tell us what to change. Every change you ask for comes back here for you to check."
            : "Everything we make for you, from first drafts to the finished files, with where each one stands."
        }
      >
        <DeliverableSummary waiting={waiting.length} working={working.length} approved={approved.length} canApprove={canApprove} />
      </PortalHero>

      {projects.length > 1 ? <FilterTabs tabs={tabs} label="Deliverables by project" countLabel=" to review" /> : null}

      {shown.length ? (
        <>
          {waiting.length ? (
            <PortalSection
              id="review"
              icon={Eye}
              title={canApprove ? "Waiting for your review" : "Ready for review"}
              description={canApprove ? "Have a look, then approve it or tell us what to change." : "Someone at your company with approval rights can sign these off."}
              count={waiting.length}
            >
              <DeliverableList deliverables={waiting} showProject={!picked} canRespond={canApprove} />
            </PortalSection>
          ) : null}
          {working.length ? (
            <PortalSection
              id="in-the-works"
              icon={Hammer}
              tone="warning"
              title="In the works"
              description="What we're making now, including anything you asked us to change."
              count={working.length}
            >
              <DeliverableList deliverables={working} showProject={!picked} canRespond={canApprove} />
            </PortalSection>
          ) : null}
          {approved.length ? (
            <PortalSection id="approved" icon={BadgeCheck} tone="success" title="Approved" description="Signed off by you, ready to download any time." count={approved.length}>
              <DeliverableList deliverables={approved} showProject={!picked} canRespond={canApprove} initial={4} />
            </PortalSection>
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
