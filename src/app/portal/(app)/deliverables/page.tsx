import type { Metadata } from "next";
import { DeliverableList } from "@/components/portal/DeliverableList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Card } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { listPortalDeliverables } from "@/services/portal";

export const metadata: Metadata = { title: "Deliverables" };

export default async function PortalDeliverablesPage() {
  const actor = await requireClientSession();
  const deliverables = await listPortalDeliverables(actor);
  const waiting = deliverables.filter((deliverable) => deliverable.status === "awaiting_approval").length;
  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Deliverables"
        description={
          waiting
            ? `${waiting} ${waiting === 1 ? "is" : "are"} ready for your review. Approve, or tell us what to change.`
            : "Everything we hand over, across your projects."
        }
      />
      <Card>
        <DeliverableList deliverables={deliverables} showProject canRespond={portalCan(actor, "approvals")} />
      </Card>
    </div>
  );
}
