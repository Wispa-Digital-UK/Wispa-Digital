import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import type { ContentEntity, PathSpec } from "@/types/cache";
import { pageTemplate } from "@/lib/page-builder";
import type { PageKey } from "@/types/page-builder";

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
  redirects: "seo-redirects",
  schemas: "seo-schemas",
  adminRole: (userId: string) => `admin-role:${userId}`,
  rolePermissions: "role-permissions",
  /** Who can be assigned work: active admins, by name. */
  teamOptions: "team-options",
  item: (entity: ContentEntity, slug: string) => `${entity}:${slug}`,
} as const;

/** Public paths that render each entity. Dynamic routes use the route pattern. */
const entityPaths: Record<ContentEntity, PathSpec[]> = {
  services: ["/", "/services", ["/services/[slug]", "page"], "/contact", "/sitemap.xml"],
  caseStudies: ["/", "/case-studies", ["/case-studies/[slug]", "page"], ["/services/[slug]", "page"], "/sitemap.xml"],
  posts: ["/blog", ["/blog/[slug]", "page"], "/sitemap.xml"],
  // Team, testimonial and technology sections can sit on any page, and the team also signs blog posts.
  team: [["/", "layout"]],
  testimonials: [["/", "layout"]],
  technologies: [["/", "layout"]],
  jobs: ["/careers", ["/careers/[slug]", "page"], "/careers/apply", "/sitemap.xml"],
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
  revalidatePath(pageTemplate(key).path);
}

/** Redirects are read only by the redirect lookup, never by a page. */
export function revalidateRedirects(): void {
  updateTag(cacheTags.redirects);
}

/** Structured data is printed in every public page's HTML. */
export function revalidateSchemas(): void {
  updateTag(cacheTags.schemas);
  revalidatePath("/", "layout");
}

/** Settings feed the header, footer and metadata of every public page. */
export function revalidateSettings(): void {
  updateTag(cacheTags.settings);
  revalidatePath("/", "layout");
}
