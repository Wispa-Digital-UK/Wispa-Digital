import { caseFilters } from "@/lib/service-pages";
import { listPublishedCaseStudies } from "@/services/case-studies";
import { listPublishedServices } from "@/services/service-catalog";
import type { SectionProps } from "@/types/page-builder";
import { CaseIndexGrid } from "./CaseIndexGrid";

/**
 * The case-studies hub: every published case study, filtered by the departments under Services.
 * Both lists are read (cached) on the server; only the filtering runs in the browser.
 */
export default async function CaseIndex({ n, content }: SectionProps<"caseIndex">) {
  const [cases, services] = await Promise.all([listPublishedCaseStudies(), listPublishedServices()]);
  return <CaseIndexGrid n={n} content={content} cases={cases} filters={caseFilters(services)} />;
}
