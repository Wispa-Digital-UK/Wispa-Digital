"use client";

import { BlogIndexGrid } from "@/components/blog/BlogIndexGrid";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import { caseFilters } from "@/lib/service-pages";
import type { SectionProps } from "@/types/page-builder";

/** The blog index in the editor's preview, which renders in the browser: the lists come from the preview's loaded collections. */
export function BlogIndexPreview({ n, content }: SectionProps<"blogIndex">) {
  const { posts, services } = useSectionCollections();
  return <BlogIndexGrid n={n} content={content} posts={posts} departments={caseFilters(services)} />;
}
