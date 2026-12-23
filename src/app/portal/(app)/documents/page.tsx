import { FileUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { DocumentFilters } from "@/components/portal/DocumentFilters";
import { DocumentList } from "@/components/portal/DocumentList";
import { FilterTabs } from "@/components/portal/FilterTabs";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ShareFileFields } from "@/components/portal/ShareFileFields";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import { documentCategoryLabels, documentCategoryOrder } from "@/config/portal";
import { requirePortalPermission } from "@/lib/portal-auth";
import { buttonClasses } from "@/lib/ui-classes";
import { singleParams } from "@/lib/url";
import { listPortalProjects } from "@/services/portal";
import { listPortalDocuments } from "@/services/portal-documents";
import type { ClientDocument } from "@/types/models/portal";
import type { DocumentTab, FilterTab } from "@/types/portal";
import { shareFileAction } from "./actions";

export const metadata: Metadata = { title: "Documents" };

const tabs: DocumentTab[] = [...documentCategoryOrder, "yours"];

/** Which tab a file sits under: the files the client's people shared together, the team's by category. */
const inTab = (document: ClientDocument, tab: DocumentTab) => (tab === "yours" ? document.fromClient : !document.fromClient && document.category === tab);

/**
 * Files between the client and the team, as cards: the team's by kind (contracts, briefs…) and the ones the client
 * shared. `?category=`, `?project=` and `?q=` (a search of names) narrow them; the counts follow the search.
 */
export default async function PortalDocumentsPage({ searchParams }: PageProps<"/portal/documents">) {
  const [actor, query] = await Promise.all([requirePortalPermission("documents"), searchParams]);
  const [documents, projects] = await Promise.all([listPortalDocuments(actor), listPortalProjects(actor)]);
  const params = singleParams(query);
  const q = (params.q ?? "").trim().slice(0, 100);
  const project = projects.some((item) => item.id === params.project) ? params.project! : "";
  const category = tabs.find((tab) => tab === params.category) ?? null;

  const needle = q.toLowerCase();
  const pool = documents.filter(
    (document) =>
      (!project || document.projectId === project) &&
      (!needle || [document.title, document.filename, document.projectName ?? ""].some((text) => text.toLowerCase().includes(needle))),
  );
  const shown = category ? pool.filter((document) => inTab(document, category)) : pool;
  const keep = (next: DocumentTab | null) => {
    const search = new URLSearchParams();
    if (next) search.set("category", next);
    if (q) search.set("q", q);
    if (project) search.set("project", project);
    return `/portal/documents${search.size ? `?${search}` : ""}`;
  };
  const filterTabs: FilterTab[] = [
    { label: "All", href: keep(null), active: !category, count: pool.length },
    ...tabs
      .filter((tab) => tab === category || documents.some((document) => inTab(document, tab)))
      .map((tab) => ({ label: tab === "yours" ? "Shared by you" : documentCategoryLabels[tab], href: keep(tab), active: tab === category, count: pool.filter((document) => inTab(document, tab)).length })),
  ];
  const fromTeam = shown.filter((document) => !document.fromClient);
  const fromYou = shown.filter((document) => document.fromClient);

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Documents"
        description="Contracts, briefs, designs and reports from the team, and the files you've shared with us."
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
              <ShareFileFields projects={projects.map((item) => ({ value: item.id, label: item.name }))} />
            </FormDialog>
          ) : null
        }
      />

      {documents.length ? (
        <>
          <div className="space-y-3">
            <DocumentFilters q={q} project={project} category={category ?? ""} projects={projects.map((item) => ({ value: item.id, label: item.name }))} />
            <FilterTabs tabs={filterTabs} label="Files by kind" countLabel=" files" />
          </div>
          {shown.length === 0 ? (
            <Card>
              <EmptyState
                title="No files match"
                description={q ? `Nothing is called “${q}” here. Try another word, or clear the filters.` : "There's nothing of this kind yet."}
                action={
                  <Link href="/portal/documents" className={buttonClasses("secondary")}>
                    Clear filters
                  </Link>
                }
              />
            </Card>
          ) : category ? (
            <DocumentList documents={shown} />
          ) : (
            <>
              {fromTeam.length ? (
                <section aria-labelledby="documents-team" className="space-y-3">
                  <h2 id="documents-team" className="font-display text-lg font-semibold text-ink-950">
                    From the team
                  </h2>
                  <DocumentList documents={fromTeam} />
                </section>
              ) : null}
              {fromYou.length ? (
                <section aria-labelledby="documents-yours" className="space-y-3">
                  <h2 id="documents-yours" className="font-display text-lg font-semibold text-ink-950">
                    Shared by you
                  </h2>
                  <DocumentList documents={fromYou} />
                </section>
              ) : null}
            </>
          )}
        </>
      ) : (
        <Card>
          <EmptyState
            title="No documents yet"
            description="Contracts, briefs and reports we share with you will be here to download, and so will the files you share with us."
          />
        </Card>
      )}
    </div>
  );
}
