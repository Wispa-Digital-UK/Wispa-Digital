import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { TestimonialDetails } from "@/components/admin/details";
import { FlagToggle } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { visibilityStats } from "@/lib/admin-stats";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { truncate } from "@/lib/utils";
import { listCaseStudyOptions } from "@/services/case-studies";
import { listTestimonials } from "@/services/testimonials";
import { deleteTestimonialAction, moveTestimonialAction, setTestimonialPublishedAction } from "./actions";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsAdminPage() {
  const actor = await requirePermission("content:write");
  const [items, caseStudies] = await Promise.all([listTestimonials(actor), listCaseStudyOptions(actor)]);
  const caseStudyLabel = new Map(caseStudies.map((option) => [option.id, option.label]));
  const byline = (authorRole: string | null, company: string | null) => [authorRole, company].filter(Boolean).join(", ");

  return (
    <>
      <AdminPageHeader
        title="Testimonials"
        stats={visibilityStats(items)}
        description="Client quotes for the home page and linked case studies."
        actions={
          <LinkButton href="/admin/testimonials/new">
            <Plus aria-hidden="true" /> Add testimonial
          </LinkButton>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Testimonials"
          title="Testimonials"
          rows={items}
          rowKey={(item) => item.id}
          searchText={(item) => `${item.authorName} ${byline(item.authorRole, item.company)} ${item.quote}`}
          reorder={(item) => ({ label: `testimonial from ${item.authorName}`, action: moveTestimonialAction.bind(null, item.id) })}
          empty={<EmptyState title="No testimonials yet" action={<LinkButton href="/admin/testimonials/new">Add a testimonial</LinkButton>} />}
          columns={[
            {
              key: "author",
              header: "Author",
              sortValue: (item) => item.authorName,
              cell: (item) => (
                <RecordCell
                  title={item.authorName}
                  href={`/admin/testimonials/${item.id}`}
                  subtitle={byline(item.authorRole, item.company)}
                  image={item.avatar?.src}
                  fallback={initials(item.authorName)}
                  shape="circle"
                />
              ),
            },
            {
              key: "quote",
              header: "Quote",
              hideBelow: "md",
              cellClassName: "min-w-64 max-w-md text-[13px] leading-5 text-ink-600 italic",
              cell: (item) => <>“{truncate(item.quote, 120)}”</>,
            },
            {
              key: "published",
              header: "Published",
              sortValue: (item) => (item.isPublished ? 1 : 0),
              cell: (item) => (
                <FlagToggle
                  checked={item.isPublished}
                  label={`Published: testimonial from ${item.authorName}`}
                  action={setTestimonialPublishedAction.bind(null, item.id)}
                />
              ),
            },
          ]}
          actions={(item) => (
            <TableActions label={`testimonial from ${item.authorName}`}>
              <ViewAction
                label={`testimonial from ${item.authorName}`}
                title={`Testimonial from ${item.authorName}`}
                description={byline(item.authorRole, item.company) || undefined}
                editHref={`/admin/testimonials/${item.id}`}
              >
                <TestimonialDetails item={item} caseStudy={item.caseStudyId ? caseStudyLabel.get(item.caseStudyId) : undefined} />
              </ViewAction>
              <EditAction href={`/admin/testimonials/${item.id}`} label={`testimonial from ${item.authorName}`} />
              <DeleteAction
                action={deleteTestimonialAction.bind(null, item.id)}
                label={`testimonial from ${item.authorName}`}
                title="Delete this testimonial?"
                body={
                  <>
                    The quote from <strong>{item.authorName}</strong> will be removed from the website.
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
