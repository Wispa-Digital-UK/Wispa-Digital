import type { ApplicationStatus } from "@/types/models/inbox";
import type { Suggestion } from "@/types/models/scoring";
import type { MovedPerson, ReasonAsked } from "@/types/scoring";

/*
 * The one rule for changing someone's stage: any stage can be chosen, and three kinds of move need a reason. They are
 * rejecting, going against the suggestion, and going back to an earlier stage. The decision box, the stage buttons,
 * the board and the bulk bars ask with this, and the server refuses with it.
 */

/** Stages that say yes to someone. */
const FORWARD: readonly ApplicationStatus[] = ["shortlisted", "interviewing", "selected"];
/** Stages from which a yes is a new decision, rather than the next step of one. */
const UNDECIDED: readonly ApplicationStatus[] = ["new", "waitlist", "rejected"];
/** The way through hiring. Rejected isn't on it: leaving it is reopening, not going back. */
const PATH: readonly ApplicationStatus[] = ["new", "waitlist", "shortlisted", "interviewing", "selected"];

/** Whether a move goes against what the score suggests. Nothing goes against "Please check", or against no suggestion. */
export function goesAgainst(suggestion: Suggestion | null, from: ApplicationStatus, to: ApplicationStatus): boolean {
  if (!suggestion || suggestion === "check" || from === to) return false;
  if (to === "rejected") return suggestion !== "reject";
  if (to === "waitlist") return suggestion === "accept" || suggestion === "reject";
  return FORWARD.includes(to) && UNDECIDED.includes(from) && suggestion !== "accept";
}

/** Whether a move takes someone back to an earlier stage, such as from Interviewing to Waitlist. */
export const goesBack = (from: ApplicationStatus, to: ApplicationStatus): boolean => PATH.includes(to) && PATH.indexOf(to) < PATH.indexOf(from);

export const needsReason = (suggestion: Suggestion | null, from: ApplicationStatus, to: ApplicationStatus): boolean =>
  (to === "rejected" && from !== to) || goesBack(from, to) || goesAgainst(suggestion, from, to);

/** What to ask before moving these people. */
export const askWhy = (people: MovedPerson[], to: ApplicationStatus): ReasonAsked => ({
  to,
  names: people.map((person) => person.name),
  against: people.filter((person) => goesAgainst(person.suggestion, person.status, to)).length,
  back: people.filter((person) => goesBack(person.status, to)).length,
});
