import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { CaseStudyDetails } from "@/components/admin/details";
import { FlagToggle } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { visibilityStats } from "@/lib/admin-stats";
import { countWhere } from "@/lib/array";
import { caseStudyEditorPath } from "@/lib/content-paths";
import { requirePermission } from "@/lib/session";
import { listCaseStudies } from "@/services/case-studies";
import { deleteCaseStudyAction, moveCaseStudyAction, setCaseStudyFeaturedAction, setCaseStudyPublishedAction } from "./actions";

export const metadata: Metadata = { title: "Case studies" };

export default async function CaseStudiesAdminPage() {
  const actor = await requirePermission("content:view");
  const items = await listCaseStudies(actor);

  return (
    <>
      <AdminPageHeader
        title="Case studies"
        stats={[...visibilityStats(items), { label: "featured", value: countWhere(items, (item) => item.isFeatured), tone: "warning" }]}
        description="Your portfolio. Featured case studies appear on the home page."
        actions={
          <LinkButton href="/admin/work/new">
            <Plus aria-hidden="true" /> New case study
          </LinkButton>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Case studies"
          title="Case studies"
          rows={items}
          rowKey={(item) => item.id}
          searchText={(item) => `${item.title} ${item.clientName} ${item.year ?? ""} ${item.tags.join(" ")}`}
          reorder={(item) => ({ label: item.title, action: moveCaseStudyAction.bind(null, item.id) })}
          empty={<EmptyState title="No case studies yet" action={<LinkButton href="/admin/work/new">Add a case study</LinkButton>} />}
          columns={[
            {
              key: "case-study",
              header: "Case study",
              sortValue: (item) => item.title,
              cell: (item) => (
                <RecordCell
                  title={item.title}
                  href={caseStudyEditorPath(item.id)}
                  subtitle={`${item.clientName}${item.year ? ` · ${item.year}` : ""}`}
                  image={item.cover?.src}
                  fallback={item.title.charAt(0).toUpperCase()}
                />
              ),
            },
            {
              key: "published",
              header: "Published",
              sortValue: (item) => (item.isPublished ? 1 : 0),
              cell: (item) => (
                <FlagToggle checked={item.isPublished} label={`Published: ${item.title}`} action={setCaseStudyPublishedAction.bind(null, item.id)} />
              ),
            },
            {
              key: "featured",
              header: "Featured",
              sortValue: (item) => (item.isFeatured ? 1 : 0),
              cell: (item) => (
                <FlagToggle checked={item.isFeatured} label={`Featured: ${item.title}`} action={setCaseStudyFeaturedAction.bind(null, item.id)} />
              ),
            },
          ]}
          actions={(item) => (
            <TableActions label={item.title}>
              <ViewAction label={item.title} title={item.title} description={`Case study for ${item.clientName}`} editHref={`/admin/work/${item.id}`}>
                <CaseStudyDetails item={item} />
              </ViewAction>
              <EditAction href={`/admin/work/${item.id}`} label={item.title} />
              <DeleteAction
                action={deleteCaseStudyAction.bind(null, item.id)}
                label={item.title}
                title="Delete this case study?"
                body={
                  <>
                    <strong>{item.title}</strong> will be removed from the website. Linked testimonials stay, unlinked.
                  </>
                }
              />
            </TableActions>
          )}
        />
      </Card>
    </>
  );
}
