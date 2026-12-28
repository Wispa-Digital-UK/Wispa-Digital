import { notFound } from "next/navigation";
import { CasePreviewCanvas } from "@/components/page-builder/preview/CasePreviewCanvas";
import { pageSectionContent } from "@/lib/page-builder";
import { requireAdmin } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getCaseStudy, listPublishedCaseStudies } from "@/services/case-studies";
import { getPageDocument } from "@/services/page-builder";
import { listPublishedServices } from "@/services/service-catalog";
import type { PreviewCaseStudyProps } from "@/types/case-editor";

/** Loads the saved case study for the preview, drafts too; from then on the editor sends every change. */
export async function PreviewCaseStudy({ searchParams }: PreviewCaseStudyProps) {
  const actor = await requireAdmin();
  const id = idSchema.safeParse((await searchParams).id);
  if (!id.success) notFound();
  const [item, cases, services, workPage] = await Promise.all([
    getCaseStudy(actor, id.data),
    listPublishedCaseStudies(),
    listPublishedServices(),
    getPageDocument("work"),
  ]);
  if (!item) notFound();
  return <CasePreviewCanvas item={item} cases={cases} services={services} contact={pageSectionContent(workPage, "work", "contact")} />;
}
