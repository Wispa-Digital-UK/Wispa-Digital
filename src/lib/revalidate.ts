import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import type { PageKey } from "@/config/pages";

/** Cache tags used by public reads (`cacheTag`) and expired by admin saves (`updateTag`). */
export const cacheTags = {
  settings: "site-settings",
  page: (key: PageKey) => `page:${key}`,
  services: "services",
  caseStudies: "case-studies",
  posts: "blog-posts",
  team: "team",
  testimonials: "testimonials",
  technologies: "technologies",
  jobs: "jobs",
  item: (entity: ContentEntity, slug: string) => `${entity}:${slug}`,
} as const;

export type ContentEntity =
  | "services"
  | "caseStudies"
  | "posts"
  | "team"
  | "testimonials"
  | "technologies"
  | "jobs";

type PathSpec = string | [path: string, type: "page" | "layout"];

/** Public paths that render each entity. Dynamic routes use the route pattern. */
const entityPaths: Record<ContentEntity, PathSpec[]> = {
  services: ["/", "/services", ["/services/[slug]", "page"], "/contact", "/sitemap.xml"],
  caseStudies: ["/", "/work", ["/work/[slug]", "page"], ["/services/[slug]", "page"], "/sitemap.xml"],
  posts: ["/blog", ["/blog/[slug]", "page"], "/sitemap.xml"],
  team: ["/about", ["/blog/[slug]", "page"]],
  testimonials: ["/", ["/work/[slug]", "page"]],
  technologies: ["/", "/technologies"],
  jobs: ["/careers", ["/careers/[slug]", "page"], "/sitemap.xml"],
};

const pagePaths: Record<PageKey, string> = {
  home: "/",
  about: "/about",
  services: "/services",
  work: "/work",
  technologies: "/technologies",
  careers: "/careers",
  blog: "/blog",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
};

function revalidate(spec: PathSpec): void {
  if (typeof spec === "string") revalidatePath(spec);
  else revalidatePath(spec[0], spec[1]);
}

/** Call from Server Actions after an entity changes. Pass old and new slugs on rename. */
export function revalidateEntity(entity: ContentEntity, slugs: Array<string | null | undefined> = []): void {
  updateTag(cacheTags[entity]);
  for (const slug of new Set(slugs)) {
    if (slug) updateTag(cacheTags.item(entity, slug));
  }
  entityPaths[entity].forEach(revalidate);
}

export function revalidatePage(key: PageKey): void {
  updateTag(cacheTags.page(key));
  revalidatePath(pagePaths[key]);
  // Detail pages read headings from their list page's content.
  if (key === "services") revalidatePath("/services/[slug]", "page");
  if (key === "work") revalidatePath("/work/[slug]", "page");
  if (key === "careers") revalidatePath("/careers/[slug]", "page");
  if (key === "blog") revalidatePath("/blog/[slug]", "page");
}

/** Settings feed the header, footer and metadata of every public page. */
export function revalidateSettings(): void {
  updateTag(cacheTags.settings);
  revalidatePath("/", "layout");
}
