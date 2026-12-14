import { servicePath } from "@/lib/content-paths";
import type { CaseStudy, Service } from "@/types/models/content";
import type { CaseFilter, ServiceNeighbours } from "@/types/site";

/** A service's number on the site ("01"), from its place among the published services. */
export function serviceNumber(services: Service[], slug: string): string {
  return String(services.findIndex((s) => s.slug === slug) + 1).padStart(2, "0");
}

/** The services before and after this one, wrapping round, for the links at the foot of its page. */
export function serviceNeighbours(services: Service[], slug: string): ServiceNeighbours | null {
  const i = services.findIndex((s) => s.slug === slug);
  if (i < 0 || services.length < 2) return null;
  return { prev: services[(i - 1 + services.length) % services.length], next: services[(i + 1) % services.length] };
}

/** Whether a case study or post carries a department's name as a tag, e.g. "Design". Case is ignored. */
export function isTaggedWith(item: Pick<CaseStudy, "tags">, department: string): boolean {
  const name = department.toLowerCase();
  return item.tags.some((tag) => tag.toLowerCase() === name);
}

/** Case studies tagged with the service's name. */
export function caseStudiesFor(cases: CaseStudy[], service: Service): CaseStudy[] {
  return cases.filter((c) => isTaggedWith(c, service.title));
}

/** The departments the case-studies hub filters by: every published service but the speciality. */
export function caseFilters(services: Service[]): CaseFilter[] {
  return services.filter((s) => !s.isSpeciality).map((s) => ({ label: s.title, href: servicePath(s.slug) }));
}
