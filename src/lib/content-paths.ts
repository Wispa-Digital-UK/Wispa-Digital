/** Public addresses of the admin's content collections. Blog posts use `postPath` (lib/blog). */
export const caseStudyPath = (slug: string) => `/case-studies/${slug}`;
export const servicePath = (slug: string) => `/services/${slug}`;
/** Job openings have no page of their own: the apply form opens with the role picked. */
export const jobApplyPath = (slug: string) => `/careers/apply?job=${encodeURIComponent(slug)}`;
