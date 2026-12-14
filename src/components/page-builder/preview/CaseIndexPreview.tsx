"use client";

import { CaseIndexGrid } from "@/components/case-studies/CaseIndexGrid";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import { caseFilters } from "@/lib/service-pages";
import type { SectionProps } from "@/types/page-builder";

/** The case-study index in the editor's preview, which renders in the browser: the lists come from the preview's loaded collections. */
export function CaseIndexPreview({ n, content }: SectionProps<"caseIndex">) {
  const { caseStudies, services } = useSectionCollections();
  return <CaseIndexGrid n={n} content={content} cases={caseStudies} filters={caseFilters(services)} />;
}
