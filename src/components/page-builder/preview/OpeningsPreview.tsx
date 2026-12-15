"use client";

import { OpeningsGrid } from "@/components/careers/OpeningsGrid";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import { toJobListing } from "@/lib/careers";
import type { SectionProps } from "@/types/page-builder";

/** The open positions in the editor's preview, which renders in the browser: the jobs come from the preview's loaded collections. */
export function OpeningsPreview({ n, content }: SectionProps<"openings">) {
  const { jobs } = useSectionCollections();
  return <OpeningsGrid n={n} content={content} jobs={jobs.map(toJobListing)} />;
}
