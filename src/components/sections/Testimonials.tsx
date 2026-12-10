import { TestimonialGrid } from "@/components/sections/TestimonialGrid";
import { listPublishedTestimonials } from "@/services/testimonials";
import type { SectionProps } from "@/types/page-builder";

/**
 * Published client quotes, from Testimonials in the admin. A server component: the list is read (cached) and rendered
 * on the server, so it adds no JavaScript to the page. Renders nothing until something is published.
 */
export default async function Testimonials({ n, content }: SectionProps<"testimonials">) {
  const items = await listPublishedTestimonials();
  return items.length ? <TestimonialGrid n={n} content={content} items={items} /> : null;
}
