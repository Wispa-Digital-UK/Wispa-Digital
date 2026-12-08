import type { GroupValues, PageDefinition } from "@/lib/page-fields";
import { aboutPage } from "./about";
import { homePage } from "./home";
import { privacyPage, termsPage } from "./legal";
import { blogPage, careersPage, contactPage, servicesPage, technologiesPage, workPage } from "./listing-pages";

/** Every page with editable copy, in admin menu order. */
export const pages = {
  home: homePage,
  about: aboutPage,
  services: servicesPage,
  work: workPage,
  technologies: technologiesPage,
  careers: careersPage,
  blog: blogPage,
  contact: contactPage,
  privacy: privacyPage,
  terms: termsPage,
} as const;

export type Pages = typeof pages;
export type PageKey = keyof Pages;
export type PageContent<K extends PageKey> = Pages[K] extends PageDefinition<infer G> ? GroupValues<G> : never;

export const pageKeys = Object.keys(pages) as PageKey[];

export function isPageKey(value: string): value is PageKey {
  return Object.hasOwn(pages, value);
}
