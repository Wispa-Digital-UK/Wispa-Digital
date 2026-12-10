/** How an SEO score reads: a word and its colour. 90+ is excellent, 70+ good, below that it needs work. */
export function seoBand(score: number): { label: string; stroke: string; text: string } {
  if (score >= 90) return { label: "Excellent", stroke: "stroke-emerald-500", text: "text-emerald-700" };
  if (score >= 70) return { label: "Good", stroke: "stroke-sun-500", text: "text-sun-700" };
  return { label: "Needs work", stroke: "stroke-danger-500", text: "text-danger-600" };
}
