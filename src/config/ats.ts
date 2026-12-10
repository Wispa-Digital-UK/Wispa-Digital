import type { AtsStage } from "@/types/admin";
import type { ApplicationStatus } from "@/types/models/inbox";

/**
 * The hiring stages, in board order. Each has its own colour for the column dot and card edge;
 * the label always sits beside it, so colour is never the only cue.
 */
export const atsStages: Record<ApplicationStatus, AtsStage> = {
  new: {
    label: "New",
    hint: "Just applied",
    dot: "bg-sky-500",
    edge: "before:bg-sky-500",
    chip: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  shortlisted: {
    label: "Shortlisted",
    hint: "Worth a conversation",
    dot: "bg-accent-500",
    edge: "before:bg-accent-500",
    chip: "bg-accent-50 text-accent-700 ring-accent-200",
  },
  interviewing: {
    label: "Interviewing",
    hint: "In interviews",
    dot: "bg-sun-500",
    edge: "before:bg-sun-500",
    chip: "bg-sun-50 text-sun-700 ring-sun-100",
  },
  selected: {
    label: "Selected",
    hint: "Offer made or hired",
    dot: "bg-emerald-500",
    edge: "before:bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  rejected: {
    label: "Rejected",
    hint: "Not this time",
    dot: "bg-ink-300",
    edge: "before:bg-ink-300",
    chip: "bg-ink-50 text-ink-600 ring-ink-200",
  },
};
