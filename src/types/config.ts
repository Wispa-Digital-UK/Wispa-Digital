import type { employmentTypes, mediaKinds, serviceIcons, socialPlatforms, technologyCategories, workModes } from "@/config/options";
import type { siteDefaults } from "@/config/site";
import type { Permission } from "@/types/auth";
import type { Metric, RichTextDoc } from "@/types/content";

export type AdminIcon =
  | "dashboard"
  | "seo"
  | "settings"
  | "pages"
  | "services"
  | "work"
  | "blog"
  | "team"
  | "testimonials"
  | "technologies"
  | "careers"
  | "applications"
  | "enquiries"
  | "media"
  | "users"
  | "activity";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: AdminIcon;
  permission?: Permission;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export type TechnologyCategory = (typeof technologyCategories)[number]["value"];

export type MediaKind = (typeof mediaKinds)[number]["value"];

export type EmploymentType = (typeof employmentTypes)[number]["value"];

export type WorkMode = (typeof workModes)[number]["value"];

export type SocialPlatform = (typeof socialPlatforms)[number]["value"];

export type ServiceIcon = (typeof serviceIcons)[number]["value"];

export interface SeedService {
  slug: string;
  title: string;
  icon: ServiceIcon;
  shortDescription: string;
  body: RichTextDoc;
  deliverables: string[];
}

export interface SeedCaseStudy {
  slug: string;
  title: string;
  clientName: string;
  summary: string;
  challenge: RichTextDoc;
  solution: RichTextDoc;
  results: RichTextDoc;
  metrics: Metric[];
  tags: string[];
  year: number;
  isFeatured: boolean;
}

export type SiteSettingsValues = typeof siteDefaults;
