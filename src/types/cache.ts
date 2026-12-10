export type ContentEntity =
  | "services"
  | "caseStudies"
  | "posts"
  | "team"
  | "testimonials"
  | "technologies"
  | "jobs";

export type PathSpec = string | [path: string, type: "page" | "layout"];
