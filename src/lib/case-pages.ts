import { servicePath } from "@/lib/content-paths";
import { richTextToPlain } from "@/lib/rich-text";
import type { CaseStudy, Service } from "@/types/models/content";
import type { CaseChapter, CaseDepartment, CaseIndexEntries } from "@/types/site";

/** The still from Interior Shop Fitters' before/after film, shown on its cards. */
export const ISF_POSTER = "/work/isf/before-poster.jpg";

/** Interior Shop Fitters' homepage scrolling on its drawing grid (1200 × 840). */
export const ISF_HOMEPAGE_FILM = "/work/isf/homepage.mp4";

/**
 * Splits the published case studies for the hub: the one the featured card tells (matched on its client name,
 * so the card follows the case study whatever its slug), and the rest, in their admin order, as cards below it.
 */
export function caseIndexEntries(cases: CaseStudy[], client: string): CaseIndexEntries {
  const name = client.trim().toLowerCase();
  const featured = (name && cases.find((c) => c.clientName.trim().toLowerCase() === name)) || null;
  return { featured, others: featured ? cases.filter((c) => c.id !== featured.id) : cases };
}

/** The case study after this one, wrapping round, so every case study leads somewhere. */
export function nextCaseStudy(cases: CaseStudy[], slug: string): CaseStudy | null {
  const i = cases.findIndex((c) => c.slug === slug);
  if (i < 0 || cases.length < 2) return null;
  return cases[(i + 1) % cases.length];
}

/** A case study's tags as departments, linked to the service page whose name they match. */
export function caseDepartments(item: CaseStudy, services: Service[]): CaseDepartment[] {
  return item.tags.map((tag) => {
    const service = services.find((s) => s.title.toLowerCase() === tag.toLowerCase());
    return { label: tag, href: service ? servicePath(service.slug) : null };
  });
}

/** The written parts of the story that have something in them. */
export function caseChapters(item: CaseStudy): CaseChapter[] {
  return [
    { title: "The challenge", doc: item.challenge },
    { title: "What we did", doc: item.solution },
    { title: "The results", doc: item.results },
  ].filter((chapter) => richTextToPlain(chapter.doc).trim());
}
