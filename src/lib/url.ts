import type { ListQuery } from "@/types/admin";

/** Admin list URL with its filters, e.g. `/admin/enquiries?status=new&page=2`. */
export function listHref(path: string, params: ListQuery): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    if (key === "page" && Number(value) <= 1) continue;
    query.set(key, String(value));
  }
  const qs = query.toString();
  return `${path}${qs ? `?${qs}` : ""}`;
}

/** A visitor-typed web address as a safe link: anything not already http(s) gets https:// in front, so it can never be a javascript: URL. */
export function externalHref(address: string): string {
  const trimmed = address.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** A link from stored rich text, or null when its scheme isn't one the editor allows (so it renders as plain text). */
export function richTextHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  const trimmed = href.trim();
  return /^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(trimmed) ? trimmed : null;
}

/** A page's search params with one value each, ready for a filters schema. */
export function singleParams(params: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
}
