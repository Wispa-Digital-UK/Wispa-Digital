import type { LengthStatus, SeoEntry } from "@/types/seo";

/** How an SEO score reads: a word and its colour. 90+ is excellent, 70+ good, below that it needs work. */
export function seoBand(score: number): { label: string; stroke: string; text: string } {
  if (score >= 90) return { label: "Excellent", stroke: "stroke-emerald-500", text: "text-emerald-700" };
  if (score >= 70) return { label: "Good", stroke: "stroke-sun-500", text: "text-sun-700" };
  return { label: "Needs work", stroke: "stroke-danger-500", text: "text-danger-600" };
}

/** Where a title or description length falls against Google's limits. */
export function lengthStatus(length: number, [min, max]: readonly [number, number]): LengthStatus {
  if (!length) return "missing";
  if (length > max) return "long";
  if (length < min) return "short";
  return "good";
}

/** The title a page or post shows in Google: its own (or its fallback), through the site's template unless it is the home page. */
export const entryTitle = (entry: Pick<SeoEntry, "metaTitle" | "fallbackTitle" | "usesTemplate">, template: string) => {
  const title = entry.metaTitle.trim() || entry.fallbackTitle;
  return entry.usesTemplate ? template.replace("%s", title) : title;
};

export const entryDescription = (entry: Pick<SeoEntry, "metaDescription" | "fallbackDescription">) =>
  entry.metaDescription.trim() || entry.fallbackDescription;
