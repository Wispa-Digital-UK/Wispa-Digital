import type { ReactNode } from "react";

export const ANALYTICS_TABS = ["overview", "leads", "revenue", "projects", "seo"] as const;

export const ANALYTICS_RANGES = ["7d", "30d", "90d", "custom"] as const;

export type AnalyticsTab = (typeof ANALYTICS_TABS)[number];

export type AnalyticsRangeKey = (typeof ANALYTICS_RANGES)[number];

/** The days a report covers, both ends included. */
export interface AnalyticsRange {
  key: AnalyticsRangeKey;
  /** yyyy-mm-dd. */
  from: string;
  to: string;
  days: number;
  /** "Last 30 days" or "1 Nov 2026 – 30 Nov 2026". */
  label: string;
  endsToday: boolean;
}

/** One bar in a breakdown: a lead source, a service. */
export interface BreakdownItem {
  label: string;
  value: number;
}

/** One step of the sales funnel, and how many leads reached it. */
export interface FunnelStep {
  label: string;
  count: number;
}

/** A calendar month and its value, oldest first in a list. */
export interface MonthValue {
  /** yyyy-mm. */
  month: string;
  value: number;
}

export interface LeadAnalytics {
  /** yyyy-mm-dd per day in the range. */
  days: string[];
  created: number[];
  won: number[];
  total: number;
  wonCount: number;
  lostCount: number;
  wonValue: number;
  /** Won as a share of the leads that were decided (won or lost), 0–100; null when none were. */
  winRate: number | null;
  funnel: FunnelStep[];
  bySource: BreakdownItem[];
}

export interface RevenueAnalytics {
  days: string[];
  /** Payments received per day. */
  collected: number[];
  collectedTotal: number;
  invoicedTotal: number;
  invoiceCount: number;
  /** Payments per month, the 12 months up to the range's end. */
  byMonth: MonthValue[];
  /** Invoiced line items in the range grouped by what they were for, before discount and VAT. */
  byService: BreakdownItem[];
}

export interface ClientAnalytics {
  newClients: number;
  /** New clients per month, the 12 months up to the range's end. */
  byMonth: MonthValue[];
}

export interface AnalyticsReport {
  range: AnalyticsRange;
  leads: LeadAnalytics;
  revenue: RevenueAnalytics;
  clients: ClientAnalytics;
}

export interface RangePickerProps {
  range: AnalyticsRange;
  tab: AnalyticsTab;
}

export interface ChartCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export interface BarListProps {
  items: BreakdownItem[];
  unit?: ChartUnit;
  /** For screen readers: what the bars count. */
  caption: string;
  empty: string;
}

export interface FunnelChartProps {
  steps: FunnelStep[];
}

export interface MonthBarsProps {
  months: MonthValue[];
  unit?: ChartUnit;
  caption: string;
  color: string;
}

export interface KpiTileProps {
  label: string;
  value: string;
  note?: string;
}

/** What a chart's numbers are: plain counts or pounds. */
export type ChartUnit = "count" | "pounds";

/** One line of the report's CSV. */
export interface ReportRow {
  section: string;
  label: string;
  value: number | string;
}
