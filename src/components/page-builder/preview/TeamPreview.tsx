"use client";

import { TeamGrid } from "@/components/sections/TeamGrid";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import type { SectionProps } from "@/types/page-builder";

/** The team section in the editor's preview, which renders in the browser: the list comes from the preview's loaded collections. */
export function TeamPreview({ n, content }: SectionProps<"team">) {
  const { team } = useSectionCollections();
  return team.length ? <TeamGrid n={n} content={content} members={team} /> : null;
}
