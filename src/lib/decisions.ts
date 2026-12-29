import { atsStages } from "@/config/ats";
import type { ApplicationStatus } from "@/types/models/inbox";
import type { Suggestion } from "@/types/models/scoring";
import type { MovedPerson, ReasonAsked, StagePlace } from "@/types/scoring";

/*
 * The one rule for changing someone's stage: where they can go next, where they can be moved back to when that was a
 * mistake, and which moves need a reason. The decision box, the stage buttons, the board and the bulk bars ask with
 * this, and the server refuses with it.
 */

/** Where someone goes next from each stage. */
const NEXT: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  new: ["shortlisted", "waitlist", "rejected", "withdrawn"],
  shortlisted: ["interviewing", "rejected", "withdrawn"],
  waitlist: ["shortlisted", "rejected", "withdrawn"],
  interviewing: ["selected", "rejected", "withdrawn"],
  selected: ["rejected", "withdrawn"],
  rejected: ["talent_pool"],
  talent_pool: ["shortlisted"],
  withdrawn: [],
};

/** Stages that say yes to someone. */
const FORWARD: readonly ApplicationStatus[] = ["shortlisted", "interviewing", "selected"];
/** Stages from which a yes is a new decision, rather than the next step of one. */
const UNDECIDED: readonly ApplicationStatus[] = ["new", "waitlist", "rejected", "talent_pool"];
/** The way through hiring, for moving back along it. */
const PATH: readonly ApplicationStatus[] = ["new", "waitlist", "shortlisted", "interviewing", "selected"];
/** Stages that end an application. The board keeps them closed until they are opened. */
export const CLOSED_STAGES: readonly ApplicationStatus[] = ["rejected", "talent_pool", "withdrawn"];

/** The stages someone can go to next. Nobody moves once they are hired. */
export const nextStages = ({ status, hired }: Pick<StagePlace, "status" | "hired">): readonly ApplicationStatus[] => (hired ? [] : NEXT[status]);

/** The stages a mistake can be put right to, always with a reason: earlier ones, or where a closed application was. */
export function backStages({ status, cameFrom, hired }: StagePlace): readonly ApplicationStatus[] {
  if (hired) return [];
  if (status === "talent_pool") return ["rejected"];
  if (status === "rejected" || status === "withdrawn") return [cameFrom ?? "new"];
  return PATH.slice(0, PATH.indexOf(status));
}

/** Why someone can't be moved there, in plain words; null when they can. */
export function moveProblem(name: string, place: StagePlace, to: ApplicationStatus): string | null {
  const next = nextStages(place);
  if (place.status === to || next.includes(to) || backStages(place).includes(to)) return null;
  if (place.hired) return `${name} is hired, so their stage can’t change.`;
  const choices = [...new Set([...next, ...backStages(place)])].map((stage) => atsStages[stage].label);
  const list = choices.length > 1 ? `${choices.slice(0, -1).join(", ")} or ${choices.at(-1)}` : choices[0];
  return `${name} can’t go from ${atsStages[place.status].label} to ${atsStages[to].label}. From here they can go to ${list}.`;
}

/** Whether a move goes against what the score suggests. Nothing goes against "Please check", or against no suggestion. */
export function goesAgainst(suggestion: Suggestion | null, from: ApplicationStatus, to: ApplicationStatus): boolean {
  if (!suggestion || suggestion === "check" || from === to) return false;
  if (to === "rejected") return suggestion !== "reject";
  if (to === "waitlist") return suggestion === "accept" || suggestion === "reject";
  return FORWARD.includes(to) && UNDECIDED.includes(from) && suggestion !== "accept";
}

/** Whether a move puts a mistake right, rather than being a next step: from Interviewing to Waitlist, or out of Rejected. */
export const goesBack = (from: ApplicationStatus, to: ApplicationStatus): boolean => from !== to && !NEXT[from].includes(to);

export const needsReason = (suggestion: Suggestion | null, from: ApplicationStatus, to: ApplicationStatus): boolean =>
  (to === "rejected" && from !== to) || goesBack(from, to) || goesAgainst(suggestion, from, to);

/** What to ask before moving these people. */
export const askWhy = (people: MovedPerson[], to: ApplicationStatus): ReasonAsked => ({
  to,
  names: people.map((person) => person.name),
  against: people.filter((person) => goesAgainst(person.suggestion, person.status, to)).length,
  back: people.filter((person) => goesBack(person.status, to)).length,
});
