import Light from "@/components/Light";
import PageHero from "@/components/PageHero";
import Contact from "@/components/sections/Contact";
import { caseChapters, caseDepartments, nextCaseStudy } from "@/lib/case-pages";
import { caseStudyPath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { pageSectionContent } from "@/lib/page-builder";
import { listPublishedCaseStudies } from "@/services/case-studies";
import { getPageDocument } from "@/services/page-builder";
import { listPublishedServices } from "@/services/service-catalog";
import type { SlugArticleProps } from "@/types/site";
import { CaseMedia } from "./CaseMedia";
import { CaseNext } from "./CaseNext";
import { CaseStory } from "./CaseStory";

/**
 * One case study: a hero with its own visual, the engagement and scope of work (plus any numbers, story and
 * gallery it has), the next case study, and the contact band from the Case studies page.
 */
export async function CaseStudyArticle({ params }: SlugArticleProps) {
  const { slug } = await params;
  const [cases, services, workPage] = await Promise.all([listPublishedCaseStudies(), listPublishedServices(), getPageDocument("work")]);
  const item = cases.find((c) => c.slug === slug);
  if (!item) return redirectOrNotFound(caseStudyPath(slug));
  const next = nextCaseStudy(cases, item.slug);

  return (
    <>
      <PageHero
        n="00"
        parent={{ href: "/case-studies", label: "Case studies" }}
        compact
        visual={<CaseMedia item={item} active film />}
        content={{
          crumb: item.clientName,
          label: item.engagement || "Case study",
          title: item.title,
          lead: item.summary,
          art: "work",
          primaryLabel: "Start a project",
          primaryHref: "/contact",
          secondaryLabel: "The engagement",
          secondaryHref: "#cstory-h",
        }}
      />
      <Light>
        <CaseStory n="01" item={item} departments={caseDepartments(item, services)} chapters={caseChapters(item)} />
      </Light>
      {next ? <CaseNext n="02" item={next} /> : null}
      <Contact n={next ? "03" : "02"} content={pageSectionContent(workPage, "work", "contact")} />
    </>
  );
}
