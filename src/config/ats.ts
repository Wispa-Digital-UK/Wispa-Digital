import type { BoardStage } from "@/types/admin";
import type { CandidateEmailKey } from "@/types/models/hiring";
import type { ApplicationStatus } from "@/types/models/inbox";

/**
 * The hiring stages, in board order. Each has its own colour: the glowing dot and meters, the column's tint,
 * the card's avatar and hover glow;
 * the label always sits beside it, so colour is never the only cue.
 */
export const atsStages: Record<ApplicationStatus, BoardStage> = {
  new: {
    label: "New",
    hint: "Just applied",
    dot: "bg-cyan-400 shadow-[0_0_10px_var(--color-cyan-400)]",
    tint: "from-cyan-400/[0.09]",
    avatar: "from-cyan-300 to-sky-500 shadow-[0_8px_20px_-10px_var(--color-cyan-400)]",
    glow: "hover:border-cyan-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-cyan-400)]",
    chip: "bg-cyan-50 text-cyan-700 ring-cyan-200 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/30",
  },
  shortlisted: {
    label: "Shortlisted",
    hint: "Worth a conversation",
    dot: "bg-teal-400 shadow-[0_0_10px_var(--color-teal-400)]",
    tint: "from-teal-400/[0.09]",
    avatar: "from-teal-300 to-cyan-500 shadow-[0_8px_20px_-10px_var(--color-teal-400)]",
    glow: "hover:border-teal-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-teal-400)]",
    chip: "bg-accent-50 text-accent-700 ring-accent-200",
  },
  waitlist: {
    label: "Waitlist",
    hint: "Good, if a place is left",
    dot: "bg-violet-400 shadow-[0_0_10px_var(--color-violet-400)]",
    tint: "from-violet-400/[0.09]",
    avatar: "from-violet-300 to-indigo-400 shadow-[0_8px_20px_-10px_var(--color-violet-400)]",
    glow: "hover:border-violet-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-violet-400)]",
    chip: "bg-violet-400/10 text-violet-700 ring-violet-400/30 dark:text-violet-300",
  },
  interviewing: {
    label: "Interviewing",
    hint: "In interviews",
    dot: "bg-amber-400 shadow-[0_0_10px_var(--color-amber-400)]",
    tint: "from-amber-400/[0.09]",
    avatar: "from-amber-300 to-orange-500 shadow-[0_8px_20px_-10px_var(--color-amber-400)]",
    glow: "hover:border-amber-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-amber-400)]",
    chip: "bg-sun-50 text-sun-700 ring-sun-100",
  },
  selected: {
    label: "Selected",
    hint: "Decided; offer and start follow",
    dot: "bg-emerald-400 shadow-[0_0_10px_var(--color-emerald-400)]",
    tint: "from-emerald-400/[0.09]",
    avatar: "from-emerald-300 to-green-500 shadow-[0_8px_20px_-10px_var(--color-emerald-400)]",
    glow: "hover:border-emerald-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-emerald-400)]",
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  rejected: {
    label: "Rejected",
    hint: "Not this time",
    dot: "bg-slate-400 shadow-[0_0_10px_var(--color-slate-400)]",
    tint: "from-slate-400/[0.09]",
    avatar: "from-slate-300 to-slate-500 shadow-[0_8px_20px_-10px_var(--color-slate-400)]",
    glow: "hover:border-slate-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-slate-400)]",
    chip: "bg-ink-50 text-ink-600 ring-ink-200",
  },
  talent_pool: {
    label: "Talent Pool",
    hint: "Kept on file for another job",
    dot: "bg-sky-400 shadow-[0_0_10px_var(--color-sky-400)]",
    tint: "from-sky-400/[0.09]",
    avatar: "from-sky-300 to-blue-500 shadow-[0_8px_20px_-10px_var(--color-sky-400)]",
    glow: "hover:border-sky-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-sky-400)]",
    chip: "bg-sky-400/10 text-sky-700 ring-sky-400/30 dark:text-sky-300",
  },
  withdrawn: {
    label: "Withdrawn",
    hint: "They pulled out",
    dot: "bg-stone-400 shadow-[0_0_10px_var(--color-stone-400)]",
    tint: "from-stone-400/[0.09]",
    avatar: "from-stone-300 to-stone-500 shadow-[0_8px_20px_-10px_var(--color-stone-400)]",
    glow: "hover:border-stone-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-stone-400)]",
    chip: "bg-stone-400/10 text-stone-700 ring-stone-400/30 dark:text-stone-300",
  },
};

/** The email HR may want to write after a move, and what the link to it says. None goes by itself. */
export const stageEmails: Partial<Record<ApplicationStatus, { template: CandidateEmailKey; offer: string }>> = {
  waitlist: { template: "waitlist", offer: "Write “still under review” email" },
  rejected: { template: "rejection", offer: "Write a rejection email" },
  talent_pool: { template: "talent_pool", offer: "Write “kept on file” email" },
  withdrawn: { template: "withdrawn", offer: "Write a confirmation email" },
};
