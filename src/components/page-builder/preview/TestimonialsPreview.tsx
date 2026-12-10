"use client";

import { TestimonialGrid } from "@/components/sections/TestimonialGrid";
import { useSectionCollections } from "@/hooks/useSectionCollections";
import type { SectionProps } from "@/types/page-builder";

/** The testimonials section in the editor's preview, which renders in the browser: the list comes from the preview's loaded collections. */
export function TestimonialsPreview({ n, content }: SectionProps<"testimonials">) {
  const { testimonials } = useSectionCollections();
  return testimonials.length ? <TestimonialGrid n={n} content={content} items={testimonials} /> : null;
}
