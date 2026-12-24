import { ExternalLink, Paintbrush } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CreatedNotice } from "@/components/admin/CreatedNotice";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { CaseStudyForm } from "@/components/forms/CaseStudyForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { caseStudyEditorPath, caseStudyPath } from "@/lib/content-paths";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getCaseStudy } from "@/services/case-studies";
import { updateCaseStudyAction } from "../actions";

export const metadata: Metadata = { title: "Edit case study" };

export default async function EditCaseStudyPage({ params, searchParams }: PageProps<"/admin/work/[id]">) {
  const actor = await requirePermission("content:edit");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const item = await getCaseStudy(actor, id);
  if (!item) notFound();

  return (
    <>
      <AdminPageHeader
        title={item.title}
        description={<StatusBadge status={item.isPublished ? "published" : "draft"} />}
        back={{ href: "/admin/work", label: "Case studies" }}
        actions={
          <>
            {item.isPublished ? (
              <LinkButton href={caseStudyPath(item.slug)} target="_blank" variant="secondary">
                <ExternalLink aria-hidden="true" /> View on site
              </LinkButton>
            ) : null}
            <LinkButton href={caseStudyEditorPath(item.id)}>
              <Paintbrush aria-hidden="true" /> Customize
            </LinkButton>
          </>
        }
      />
      <CreatedNotice show={query.saved === "created"} label="Case study" />
      <CaseStudyForm action={updateCaseStudyAction.bind(null, item.id)} initial={item} />
    </>
  );
}
