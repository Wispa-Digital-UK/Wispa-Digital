import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { ActionButton, FlagToggle, MoveButtons } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
import { listCaseStudies } from "@/services/case-studies";
import { deleteCaseStudyAction, moveCaseStudyAction, setCaseStudyFeaturedAction, setCaseStudyPublishedAction } from "./actions";

export const metadata: Metadata = { title: "Case studies" };

export default async function CaseStudiesAdminPage() {
  const actor = await requirePermission("content:write");
  const items = await listCaseStudies(actor);

  return (
    <>
      <AdminPageHeader
        title="Case studies"
        description="Your portfolio. Featured case studies appear on the home page."
        actions={
          <LinkButton href="/admin/work/new">
            <Plus aria-hidden="true" /> New case study
          </LinkButton>
        }
      />
      <Card>
        {items.length === 0 ? (
          <EmptyState title="No case studies yet" action={<LinkButton href="/admin/work/new">Add a case study</LinkButton>} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH className="w-20">Order</TH>
                <TH>Case study</TH>
                <TH>Published</TH>
                <TH>Featured</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {items.map((item, index) => (
                <TR key={item.id}>
                  <TD>
                    <MoveButtons label={item.title} action={moveCaseStudyAction.bind(null, item.id)} isFirst={index === 0} isLast={index === items.length - 1} />
                  </TD>
                  <TD>
                    <div className="flex items-center gap-3">
                      {item.cover ? (
                        <MediaThumb src={item.cover.src} alt="" className="size-11 shrink-0" />
                      ) : (
                        <span className="size-11 shrink-0 rounded-lg bg-ink-100" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <Link href={`/admin/work/${item.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                          {item.title}
                        </Link>
                        <p className="text-xs text-ink-500">
                          {item.clientName}
                          {item.year ? ` · ${item.year}` : ""}
                        </p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <FlagToggle checked={item.isPublished} label={`Published: ${item.title}`} action={setCaseStudyPublishedAction.bind(null, item.id)} />
                  </TD>
                  <TD>
                    <FlagToggle checked={item.isFeatured} label={`Featured: ${item.title}`} action={setCaseStudyFeaturedAction.bind(null, item.id)} />
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/work/${item.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteCaseStudyAction.bind(null, item.id)}
                        variant="ghost"
                        ariaLabel={`Delete ${item.title}`}
                        confirm={{ title: "Delete this case study?", body: <><strong>{item.title}</strong> will be removed from the website. Linked testimonials stay, unlinked.</> }}
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
