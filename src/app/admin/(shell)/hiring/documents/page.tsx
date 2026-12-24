import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DocumentSearchBar } from "@/components/admin/hiring/DocumentSearchBar";
import { DocumentTable } from "@/components/admin/hiring/DocumentTable";
import { FolderCard } from "@/components/admin/hiring/FolderCard";
import { FolderDialog } from "@/components/admin/hiring/FolderDialog";
import { UploadDocumentDialog } from "@/components/admin/hiring/UploadDocumentDialog";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { documentsHref, hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { documentSearchSchema } from "@/lib/validations/hiring";
import { listApplicantOptions } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";
import { getFolderView, listFolderOptions } from "@/services/hr-documents";
import type { DocumentAccess } from "@/types/hiring";

export const metadata: Metadata = { title: "HR documents" };

/**
 * Private HR files in nested folders. Nothing here is public: files open only through short-lived links after a
 * permission check, and every open and download is logged. Admin-only folders and files are hidden from everyone else.
 */
export default async function DocumentsPage({ searchParams }: PageProps<"/admin/hiring/documents">) {
  const actor = await requirePermission("hrdocs:view");
  const filters = documentSearchSchema.parse(singleParams(await searchParams));
  const [view, folders, departments, jobs, applicants] = await Promise.all([
    getFolderView(actor, filters),
    listFolderOptions(actor),
    listDepartmentFilterOptions(),
    can(actor, "applicants:view") ? listJobOptions(actor) : Promise.resolve([]),
    listApplicantOptions(actor),
  ]);
  if (!view) notFound();

  const access: DocumentAccess = {
    create: can(actor, "hrdocs:create"),
    edit: can(actor, "hrdocs:edit"),
    delete: can(actor, "hrdocs:delete"),
    admin: actor.role === "admin",
  };
  const folder = view.folder;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.documents} />
      <AdminPageHeader
        title={view.searching ? "Search results" : (folder?.name ?? "HR documents")}
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description={
          <nav aria-label="Folder path">
            <ol className="flex flex-wrap items-center gap-1 text-sm">
              <li>
                <Link href={documentsHref()} className="text-accent-700 hover:underline">
                  All folders
                </Link>
              </li>
              {view.crumbs.map((crumb, index) => (
                <li key={crumb.id} className="flex items-center gap-1">
                  <ChevronRight className="size-3.5 text-ink-400" aria-hidden="true" />
                  {index === view.crumbs.length - 1 ? (
                    <span aria-current="page" className="text-ink-700">
                      {crumb.name}
                    </span>
                  ) : (
                    <Link href={documentsHref({ folder: crumb.id })} className="text-accent-700 hover:underline">
                      {crumb.name}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        }
        actions={
          !view.searching && access.create ? (
            <div className="flex flex-wrap gap-2">
              <FolderDialog folder={null} parentId={folder?.id ?? null} isAdmin={access.admin} departments={departments} jobs={jobs} />
              {folder ? <UploadDocumentDialog folderId={folder.id} folderName={folder.name} isAdmin={access.admin} applicants={applicants} jobs={jobs} /> : null}
            </div>
          ) : null
        }
      />

      <div className="grid gap-6">
        <DocumentSearchBar q={filters.q} tag={filters.tag} tags={view.tags} resetHref={folder ? documentsHref({ folder: folder.id }) : documentsHref()} />

        {view.folders.length ? (
          <section aria-label="Folders">
            <h2 className="mb-3 text-sm font-semibold text-ink-700">{view.searching ? "Matching folders" : "Folders"}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {view.folders.map((item) => (
                <FolderCard key={item.id} folder={item} access={access} folders={folders} departments={departments} jobs={jobs} />
              ))}
            </ul>
          </section>
        ) : null}

        {folder || view.searching ? (
          <section aria-label="Files" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
            <DocumentTable
              documents={view.documents}
              access={access}
              folders={folders}
              applicants={applicants}
              jobs={jobs}
              showFolder={view.searching}
              title={view.searching ? "Matching files" : "Files"}
              empty={
                view.searching ? (
                  <EmptyState title="Nothing matches" description="Try another word or tag." />
                ) : (
                  <EmptyState title="No files in this folder" description={access.create ? "Upload one with the Upload button." : "Files added here will be listed."} />
                )
              }
            />
          </section>
        ) : !view.folders.length ? (
          <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
            <EmptyState title="No folders yet" description="Make the first one with New folder." />
          </div>
        ) : null}
      </div>
    </>
  );
}
