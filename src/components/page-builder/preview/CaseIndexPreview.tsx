"use client";

import { CaseIndexView } from "@/components/case-studies/CaseIndexView";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import type { SectionProps } from "@/types/page-builder";

/** The case-studies hub in the editor's preview, which renders in the browser: the list comes from the preview's loaded collections. */
export function CaseIndexPreview({ n, content }: SectionProps<"caseIndex">) {
  const { caseStudies } = useSectionCollections();
  return <CaseIndexView n={n} content={content} cases={caseStudies} />;
}
