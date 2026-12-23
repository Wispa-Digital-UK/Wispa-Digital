import { truncate } from "@/lib/utils";
import type { ProgressDigest } from "@/types/services";

/**
 * The progress digest's portal notification: where the project stands, what was finished and what's next, short
 * enough for a toast. It opens the project page, whose "Latest progress" card has the details.
 */
export function digestNotice(digest: ProgressDigest): string {
  const parts = [`${digest.statusLabel} · ${digest.progress}% done`];
  if (digest.done.length) parts.push(`Finished: ${digest.done.map((step) => step.title).join(", ")}`);
  if (digest.next) parts.push(`Next: ${digest.next.title}`);
  if (digest.awaitingYou.length) parts.push(`${digest.awaitingYou.length} waiting for your review`);
  return truncate(parts.join(" · "), 240);
}
