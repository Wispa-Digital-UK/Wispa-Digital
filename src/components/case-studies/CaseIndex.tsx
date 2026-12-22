import { listPublishedCaseStudies } from "@/services/case-studies";
import type { SectionProps } from "@/types/page-builder";
import { CaseIndexView } from "./CaseIndexView";

/**
 * The case-studies hub section. A server component: the published case studies are read (cached) on the server,
 * so the featured card and the cards under it link to their own pages without adding JavaScript.
 */
export default async function CaseIndex({ n, content }: SectionProps<"caseIndex">) {
  const cases = await listPublishedCaseStudies();
  return <CaseIndexView n={n} content={content} cases={cases} />;
}
