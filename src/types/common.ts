import type { ReactNode } from "react";

export interface ClassNameProps {
  className?: string;
}

export interface ChildrenProps {
  children: ReactNode;
}

export interface SelectOption {
  value: string;
  label: string;
}

/** A stored date or time: a Date, an ISO string, or a plain YYYY-MM-DD day. */
export type DateInput = Date | string;

/** How a date reads: 30 Dec 2026 · 30 Dec · 30 December 2026 · 30/12/2026 · 30 Dec 2026, 12:00 · Wed, 30 Dec 2026, 12:00 · 12:00. */
/** The routes that serve profile photos, each checking who asks: a client sees their own people, staff see any client login. */
export type PhotoRoute = "/portal/photos" | "/admin/photos";

export type DateStyle = "date" | "shortDate" | "longDate" | "numericDate" | "dateTime" | "weekdayDateTime" | "weekdayLongDate" | "weekdayShortDate" | "time";
