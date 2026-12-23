import { formatDate } from "@/lib/dates";
import { capitalize } from "@/lib/text";
import type { ClientDeliverable, ClientMilestone, DeliverableStatus, PortalEvent } from "@/types/models/portal";
import type { HeadlineInput, MilestoneStage } from "@/types/portal";

/*
 * The portal's project story in plain words: one line on where a project is, a sentence for each thing that
 * happened, and whether a date is close. No team jargon: steps, reviews and dates, as the client thinks of them.
 */

/** A percentage as a whole number from 0 to 100, for bars and rings. */
export function clampPercent(value: number): number {
  return Math.min(Math.max(Math.round(value), 0), 100);
}

/** A due date this close (in days) shows in amber. */
export const SOON_DAYS = 7;

/** Days from today to a yyyy-mm-dd date: 0 today, negative once it's past. */
export function daysUntil(date: string, now = Date.now()): number {
  const today = new Date(now);
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - start) / 86_400_000);
}

/** Due within a week, or already past: worth showing in amber. */
export function dueSoon(date: string | null, now = Date.now()): boolean {
  return date !== null && daysUntil(date, now) <= SOON_DAYS;
}

/** "due 15 Jan", "due today", "due tomorrow" or "was due 2 Jan", to go inside a sentence. */
export function dueClause(date: string, now = Date.now()): string {
  const days = daysUntil(date, now);
  if (days === 0) return "due today";
  if (days === 1) return "due tomorrow";
  return days < 0 ? `was due ${formatDate(date)}` : `due ${formatDate(date)}`;
}

/** "Due 15 Jan", "Due today", "Due tomorrow" or "Was due 2 Jan", on its own. */
export function dueLabel(date: string, now = Date.now()): string {
  return capitalize(dueClause(date, now));
}

/** Where a step stands: finished, the one being worked on now, or still to come. */
export function milestoneStage(milestone: ClientMilestone, currentId: string | null): MilestoneStage {
  if (milestone.completedAt) return "done";
  return milestone.id === currentId ? "current" : "upcoming";
}

/**
 * How far a deliverable has come on its three steps (we make it, you review it, approved): 0 while we make it or
 * change it, 1 while it waits for the client, 2 once approved.
 */
export function deliverableStep(status: DeliverableStatus): number {
  if (status === "approved") return 2;
  return status === "awaiting_approval" ? 1 : 0;
}

/** One plain sentence on where a project is right now, what matters to the client first. */
export function projectHeadline({ status, progress, current, waiting }: HeadlineInput): string {
  if (status === "completed") return "All done. This project is complete, and everything we made for you is below.";
  if (status === "cancelled") return "This project was stopped. Message us if you have any questions.";
  if (status === "on_hold") return "This project is paused for now. Message us any time if you have questions.";
  if (waiting.length === 1) return `We're waiting for your review of “${waiting[0]!.title}”. Have a look when you can.`;
  if (waiting.length > 1) return `${waiting.length} pieces of work are waiting for your review. Have a look when you can.`;
  if (current) return current.dueDate ? `We're working on “${current.title}”, due ${formatDate(current.dueDate)}.` : `We're working on “${current.title}”.`;
  if (status === "planning") return "We're planning the work and will share the first steps soon.";
  return `Work is under way: ${progress}% done so far.`;
}

/** What happened, as one sentence: "We finished “Design”", "You approved “Logo”". */
export function eventSentence(event: Pick<PortalEvent, "kind" | "title">): string {
  const title = `“${event.title}”`;
  switch (event.kind) {
    case "deliverable_ready":
      return `We shared ${title} for your review`;
    case "deliverable_approved":
      return `You approved ${title}`;
    case "changes_requested":
      return `You asked for changes to ${title}`;
    case "milestone_done":
      return `We finished ${title}`;
    case "document_shared":
      return `We shared the file ${title}`;
    case "document_shared_by_you":
      return `You shared the file ${title}`;
  }
}

/** The approved work, the latest signed off first: the order an "Approved" list reads in, cut to its newest few. */
export function newestApproved(deliverables: ClientDeliverable[]): ClientDeliverable[] {
  return deliverables.filter((item) => item.status === "approved").sort((a, b) => (b.approvedAt ?? "").localeCompare(a.approvedAt ?? ""));
}
