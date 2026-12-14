import "server-only";
import { listPublishedPosts } from "@/services/blog-posts";
import { listPublishedCaseStudies } from "@/services/case-studies";
import { listPublishedServices } from "@/services/service-catalog";
import { listPublishedTeam } from "@/services/team";
import { listPublishedTechnologies } from "@/services/technologies";
import { listPublishedTestimonials } from "@/services/testimonials";
import type { SectionCollections } from "@/types/page-builder";

/**
 * Every published collection a section can list, for the editor's preview, which renders in the browser and
 * can add any section. Public pages don't use this: their sections read their own list on the server.
 */
export async function loadSectionCollections(): Promise<SectionCollections> {
  const [team, testimonials, technologies, caseStudies, services, posts] = await Promise.all([
    listPublishedTeam(),
    listPublishedTestimonials(),
    listPublishedTechnologies(),
    listPublishedCaseStudies(),
    listPublishedServices(),
    listPublishedPosts(),
  ]);
  return { team, testimonials, technologies, caseStudies, services, posts };
}
