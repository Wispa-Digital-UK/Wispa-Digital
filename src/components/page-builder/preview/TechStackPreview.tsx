"use client";

import { TechStackList } from "@/components/sections/TechStackList";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import type { SectionProps } from "@/types/page-builder";

/** The techStack section in the editor's preview, which renders in the browser: the list comes from the preview's loaded collections. */
export function TechStackPreview({ n, content }: SectionProps<"techStack">) {
  const { technologies } = useSectionCollections();
  return technologies.length ? <TechStackList n={n} content={content} items={technologies} /> : null;
}
