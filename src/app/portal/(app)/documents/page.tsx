import type { Metadata } from "next";
import { DocumentList } from "@/components/portal/DocumentList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Card } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { listPortalDocuments } from "@/services/portal-documents";

export const metadata: Metadata = { title: "Documents" };

export default async function PortalDocumentsPage() {
  const actor = await requirePortalPermission("documents");
  const documents = await listPortalDocuments(actor);
  return (
    <div className="space-y-6">
      <PortalPageHeader title="Documents" description="Contracts, briefs and files we've shared with you." />
      <Card>
        <DocumentList documents={documents} />
      </Card>
    </div>
  );
}
