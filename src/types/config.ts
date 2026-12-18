import type { caseVisuals, employmentTypes, mediaKinds, serviceIcons, socialPlatforms, technologyCategories, workModes } from "@/config/options";
import type { siteDefaults } from "@/config/site";
import type { Permission } from "@/types/auth";
import type { NavCounts } from "@/types/services";
import type { CaseSection } from "@/types/case-sections";
import type { Metric, RichTextDoc, VideoRef } from "@/types/content";
import type { CaseFact } from "@/types/models/content";
import type { ClientStatus, LeadPriority, LeadSource, LeadStage } from "@/types/models/crm";
import type { LineItem, PaymentMethod, ProposalStatus } from "@/types/models/billing";
import type { DeliverableStatus, ProjectStatus } from "@/types/models/portal";

export type AdminIcon =
  | "dashboard"
  | "analytics"
  | "leads"
  | "clients"
  | "proposals"
  | "invoices"
  | "projects"
  | "tasks"
  | "deliverables"
  | "faqs"
  | "pipeline"
  | "messages"
  | "newsletter"
  | "campaigns"
  | "integrations"
  | "notifications"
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
  /** Which of the sidebar's counts shows as a badge beside it. */
  badge?: keyof NavCounts;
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

export type CaseVisual = (typeof caseVisuals)[number]["value"];

export type ServiceIcon = (typeof serviceIcons)[number]["value"];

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

/** A case study seeded with the full page template: the case study page's own content as well as the card's. */
export interface SeedCaseStudyPage extends Omit<SeedCaseStudy, "challenge" | "solution" | "results" | "metrics"> {
  engagement: string;
  art: CaseVisual | null;
  scope: string[];
  heroVideo: VideoRef | null;
  heroFigure: string;
  heroCaption: string;
  ctaLabel: string;
  facts: CaseFact[];
  sections: CaseSection[];
}

export type SiteSettingsValues = typeof siteDefaults;

/** A demo client for `npm run db:seed`. */
export interface SeedContact {
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  isPrimary: boolean;
}

export interface SeedClient {
  name: string;
  company: string;
  email: string;
  phone: string | null;
  website: string | null;
  address: string | null;
  status: ClientStatus;
  notes: string | null;
  addedDaysAgo: number;
  contacts: SeedContact[];
}

/** A demo lead for `npm run db:seed`. Days are relative to the day the seed runs. */
export interface SeedLead {
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  budget: number | null;
  source: LeadSource;
  stage: LeadStage;
  priority: LeadPriority;
  details: string;
  addedDaysAgo: number;
  /** Negative means overdue. */
  followUpInDays: number | null;
  /** Index into the seeded clients, for leads that were won. */
  client: number | null;
}

/** A demo proposal for `npm run db:seed`, for one seeded lead or client. Days are relative to the seed run. */
export interface SeedProposal {
  title: string;
  /** Index into the seeded leads. */
  lead: number | null;
  /** Index into the seeded clients. */
  client: number | null;
  status: ProposalStatus;
  items: LineItem[];
  discount: number;
  taxRate: number;
  createdDaysAgo: number;
  sentDaysAgo: number | null;
  respondedDaysAgo: number | null;
  responseNote: string | null;
  notes: string | null;
}

export interface SeedPayment {
  daysAgo: number;
  /** The share of the invoice's total, 1 for all of it. */
  share: number;
  method: PaymentMethod;
  reference: string | null;
}

/** A demo invoice for `npm run db:seed`. Its status follows from its payments, so a part-paid one stays sent. */
export interface SeedInvoice {
  /** Index into the seeded clients. */
  client: number;
  /** Index into the seeded proposals. */
  proposal: number | null;
  items: LineItem[];
  discount: number;
  taxRate: number;
  issuedDaysAgo: number;
  /** Negative when the due date has passed. */
  dueInDays: number;
  sent: boolean;
  notes: string | null;
  payments: SeedPayment[];
}

/** A deliverable on a demo portal project. Day counts are from today; negative is in the past. */
export interface SeedDeliverable {
  title: string;
  description: string | null;
  status: DeliverableStatus;
  dueInDays: number | null;
  submittedDaysAgo: number | null;
  approvedDaysAgo: number | null;
}

/** A demo portal project. `budget` and `internalNotes` are team-only, there to prove the portal never shows them. */
export interface SeedProject {
  name: string;
  summary: string;
  status: ProjectStatus;
  progress: number;
  startedDaysAgo: number;
  dueInDays: number | null;
  budget: number;
  internalNotes: string;
  clientVisible: boolean;
  deliverables: SeedDeliverable[];
}

/** A demo portal invoice: one line, 20% VAT. `paid` is the share already paid (0, part or 1). */
export interface SeedPortalInvoice {
  description: string;
  amount: number;
  issuedDaysAgo: number;
  dueInDays: number;
  paid: number;
}

/** A demo client with a portal login, for `npm run db:seed` with SEED_PORTAL_PASSWORD set. */
export interface SeedPortalClient {
  name: string;
  company: string;
  email: string;
  login: { name: string; email: string };
  projects: SeedProject[];
  invoices: SeedPortalInvoice[];
}
