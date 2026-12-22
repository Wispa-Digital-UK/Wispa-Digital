import type { ModulePlan } from "@/types/admin";

/** Modules whose pages are in the sidebar now and are built in a later phase. */
export const moduleRoadmap = {
  faqs: {
    title: "FAQs",
    description: "Questions and answers for pages and services, in the order you choose.",
    phase: "Phase 4",
    icon: "faqs",
    features: ["Question, answer, category and publish switch", "Drag to reorder", "Link each FAQ to the pages and services it belongs on"],
  },
  hiringPipeline: {
    title: "Hiring pipeline",
    description: "The full hiring board with bulk moves and stage emails.",
    phase: "Phase 4",
    icon: "pipeline",
    features: ["Move several applicants at once", "Email templates for each stage", "Stage history per applicant"],
    meanwhile: { label: "Open the applicant board", href: "/admin/applications" },
  },
  newsletter: {
    title: "Newsletter",
    description: "Subscribers and the emails you send them.",
    phase: "Phase 5",
    icon: "newsletter",
    features: ["Subscribers with source and status, CSV import and export", "Write, schedule and send to a segment", "Sent, opened, clicked and bounced"],
  },
  campaigns: {
    title: "Campaigns",
    description: "Marketing campaigns, their budgets and the leads they bring in.",
    phase: "Phase 5",
    icon: "campaigns",
    features: ["Channel, dates, budget and status", "Leads linked by source or UTM tags", "Return on spend at a glance"],
  },
} satisfies Record<string, ModulePlan>;
