import { FileUp } from "lucide-react";
import type { Metadata } from "next";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { DocumentList } from "@/components/portal/DocumentList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ShareFileFields } from "@/components/portal/ShareFileFields";
import { Card } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { listPortalProjects } from "@/services/portal";
import { listPortalDocuments } from "@/services/portal-documents";
import { shareFileAction } from "./actions";

export const metadata: Metadata = { title: "Documents" };

export default async function PortalDocumentsPage() {
  const actor = await requirePortalPermission("documents");
  const [documents, projects] = await Promise.all([listPortalDocuments(actor), listPortalProjects(actor)]);
  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Documents"
        description="Files we've shared with you, and files you've shared with us."
        actions={
          projects.length ? (
            <FormDialog
              action={shareFileAction}
              title="Share a file"
              description="Send the team a document, image, video or zip of up to 50 MB. They're told as soon as it arrives."
              submitLabel="Share file"
              triggerVariant="primary"
              trigger={
                <>
                  <FileUp aria-hidden="true" /> Share a file
                </>
              }
            >
              <ShareFileFields projects={projects.map((project) => ({ value: project.id, label: project.name }))} />
            </FormDialog>
          ) : null
        }
      />
      <Card>
        <DocumentList documents={documents} />
      </Card>
    </div>
  );
}
