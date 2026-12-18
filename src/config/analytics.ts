import type { AnalyticsTab } from "@/types/analytics";

export const analyticsTabLabels: Record<AnalyticsTab, string> = {
  overview: "Overview",
  leads: "Leads",
  revenue: "Revenue",
  projects: "Projects",
  seo: "SEO",
};

/** Days in each preset range, today included. */
export const rangeDays = { "7d": 7, "30d": 30, "90d": 90 } as const;

/** A custom range is capped at a year so the daily charts stay readable. */
export const MAX_RANGE_DAYS = 366;

/** Breakdowns show this many bars and fold the rest into "Other". */
export const BREAKDOWN_LIMIT = 6;
