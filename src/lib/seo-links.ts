import { isRecord } from "@/lib/utils";

/** A site path in stored content: starts with one slash, no file extension, no spaces. */
const SITE_PATH = /^\/(?!\/)[^\s.?#]*(?:[?#]\S*)?$/;

/**
 * Every internal link in a stored document (page builder content or a rich-text body), as a bare path.
 * Image and file paths are skipped because they carry an extension.
 */
export function collectInternalLinks(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    if (SITE_PATH.test(value)) {
      const path = value.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
      found.add(path);
    }
  } else if (Array.isArray(value)) {
    for (const item of value) collectInternalLinks(item, found);
  } else if (isRecord(value)) {
    for (const item of Object.values(value)) collectInternalLinks(item, found);
  }
  return found;
}
