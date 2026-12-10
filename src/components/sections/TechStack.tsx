import { TechStackList } from "@/components/sections/TechStackList";
import { listPublishedTechnologies } from "@/services/technologies";
import type { SectionProps } from "@/types/page-builder";

/**
 * Published technologies by category, from Technologies in the admin. A server component: the list is read (cached) and rendered
 * on the server, so it adds no JavaScript to the page. Renders nothing until something is published.
 */
export default async function TechStack({ n, content }: SectionProps<"techStack">) {
  const items = await listPublishedTechnologies();
  return items.length ? <TechStackList n={n} content={content} items={items} /> : null;
}
