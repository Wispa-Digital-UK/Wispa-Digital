import { servicePath } from "@/lib/content-paths";
import { richTextToPlain } from "@/lib/rich-text";
import type { VideoRef } from "@/types/content";
import type { CaseStudy, Service } from "@/types/models/content";
import type { CaseChapter, CaseDepartment, CaseFeatureLayout, CaseIndexEntries } from "@/types/site";

/** The still from Interior Shop Fitters' before/after film, shown on its cards. */
export const ISF_POSTER = "/work/isf/before-poster.jpg";

/** Interior Shop Fitters' homepage scrolling on its drawing grid. */
export const ISF_HOMEPAGE_VIDEO: VideoRef = {
  src: "/work/isf/homepage.mp4",
  title: "Interior Shop Fitters homepage, scrolling through the website design",
  poster: null,
  width: 1200,
  height: 840,
  mediaId: null,
};

/** Client names as people type them: spaces around them and capitals don't matter. */
export const sameClient = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Splits the published case studies for the hub: the one behind each featured card (matched on client name, so a
 * card follows its case study whatever the slug; null until published), and the rest, in their admin order.
 */
export function caseIndexEntries(cases: CaseStudy[], clients: string[]): CaseIndexEntries {
  const others = [...cases];
  const featured = clients.map((client) => {
    const i = others.findIndex((c) => sameClient(c.clientName, client));
    return i < 0 ? null : others.splice(i, 1)[0];
  });
  return { featured, others };
}

/** The hub's rows: the first card on its own, then two per row; a last card without a partner takes the whole row. */
export function caseFeatureLayout(index: number, count: number): CaseFeatureLayout {
  if (index === 0) return "lead";
  return index === count - 1 && index % 2 === 1 ? "split" : "half";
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
