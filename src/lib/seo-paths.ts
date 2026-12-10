import { PRIVATE_PATHS } from "@/config/seo";

/** A site path as redirects and the 404 log store it: leading slash, no trailing slash, no query or hash. */
export function normalizePath(value: string): string {
  const path = value.trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0] || "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : withSlash;
}

/** Admin, login, preview and API paths: never redirected, crawled or listed. */
export const isPrivatePath = (path: string) =>
  PRIVATE_PATHS.some((prefix) => path === prefix.replace(/\/$/, "") || path.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`));

/** True when `path` is `prefix` or inside it, e.g. /careers/apply is under /careers. */
export const isUnderPath = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix.replace(/\/$/, "")}/`);
