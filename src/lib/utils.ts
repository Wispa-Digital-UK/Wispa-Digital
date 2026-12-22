import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const longDateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
const numericDateFormatter = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return dateFormatter.format(new Date(value));
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return dateTimeFormatter.format(new Date(value));
}

/** "11 December 2026": for article dates written out in full. */
export function formatLongDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return longDateFormatter.format(new Date(value));
}

/** "09/12/2026": the UK's numeric date. */
export function formatNumericDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return numericDateFormatter.format(new Date(value));
}

/** "9 Dec": for cards and rows where the year is obvious. */
export function formatShortDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  return shortDateFormatter.format(new Date(value));
}

const moneyFormatter = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** Pounds with no pence, e.g. "£12,500"; a dash when there is no amount. */
export function formatMoney(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : moneyFormatter.format(value);
}

const relativeFormatter = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

/** "just now", "5 minutes ago", "yesterday"; past a week, the date and time. Call it only in the browser or per request. */
export function timeAgo(value: Date | string, now = Date.now()): string {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  if (seconds > -45) return "just now";
  if (seconds > -3600) return relativeFormatter.format(Math.round(seconds / 60), "minute");
  if (seconds > -86_400) return relativeFormatter.format(Math.round(seconds / 3600), "hour");
  if (seconds > -604_800) return relativeFormatter.format(Math.round(seconds / 86_400), "day");
  return formatDateTime(value);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function truncate(value: string, length: number): string {
  return value.length > length ? `${value.slice(0, length - 1).trimEnd()}…` : value;
}

/** Parses a positive page number from a search param. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number.parseInt(raw ?? "1", 10);
  // Capped, so a made-up ?page=1e21 is just an empty page, not a database error.
  return Number.isFinite(page) && page > 0 ? Math.min(page, 10_000) : 1;
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
