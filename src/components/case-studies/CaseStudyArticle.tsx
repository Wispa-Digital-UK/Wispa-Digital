import { caseDepartments, nextCaseStudy } from "@/lib/case-pages";
import { caseStudyPath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { pageSectionContent } from "@/lib/page-builder";
import { listPublishedCaseStudies } from "@/services/case-studies";
import { getPageDocument } from "@/services/page-builder";
import { listPublishedServices } from "@/services/service-catalog";
import type { SlugArticleProps } from "@/types/site";
import { CaseStudyLayout } from "./CaseStudyLayout";

/** One case study: reads it with the other published ones, the services and the Case studies page, then lays it out. */
export async function CaseStudyArticle({ params }: SlugArticleProps) {
  const { slug } = await params;
  const [cases, services, workPage] = await Promise.all([listPublishedCaseStudies(), listPublishedServices(), getPageDocument("work")]);
  const item = cases.find((c) => c.slug === slug);
  if (!item) return redirectOrNotFound(caseStudyPath(slug));

  return (
    <CaseStudyLayout
      item={item}
      departments={caseDepartments(item, services)}
      next={nextCaseStudy(cases, item.slug)}
      contact={pageSectionContent(workPage, "work", "contact")}
    />
  );
}
