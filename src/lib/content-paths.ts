/** Public addresses of the admin's content collections. Blog posts use `postPath` (lib/blog). */
export const caseStudyPath = (slug: string) => `/case-studies/${slug}`;
export const servicePath = (slug: string) => `/services/${slug}`;
export const jobPath = (slug: string) => `/careers/${slug}`;

/** The customizers in the admin: one per website page, one per case study. */
export const pageEditorPath = (key: string) => `/admin/pages/${key}`;
export const caseStudyEditorPath = (id: string) => `/admin/work/${id}/customize`;
