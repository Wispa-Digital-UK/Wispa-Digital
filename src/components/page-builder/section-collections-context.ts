import { createContext } from "react";
import type { SectionCollections } from "@/types/page-builder";

/** Published collections for the sections that list them. */
export const SectionCollectionsContext = createContext<SectionCollections>({ team: [], testimonials: [], technologies: [], caseStudies: [], services: [], posts: [], jobs: [] });
