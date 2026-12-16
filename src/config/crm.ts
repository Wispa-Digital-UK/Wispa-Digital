import type { BoardStage } from "@/types/admin";
import type { BadgeTone } from "@/types/ui";
import type { ClientHealth, ClientStatus, LeadPriority, LeadSource, LeadStage } from "@/types/models/crm";
import type { EnquiryStatus } from "@/types/models/inbox";

/** The sales stages, in board order, each with its own colour (the label always sits beside it). */
export const leadStages: Record<LeadStage, BoardStage> = {
  new: {
    label: "New",
    hint: "Not contacted yet",
    dot: "bg-sky-400 shadow-[0_0_10px_var(--color-sky-400)]",
    tint: "from-sky-400/[0.09]",
    avatar: "from-sky-300 to-blue-500 shadow-[0_8px_20px_-10px_var(--color-sky-400)]",
    glow: "hover:border-sky-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-sky-400)]",
    chip: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  contacted: {
    label: "Contacted",
    hint: "In conversation",
    dot: "bg-teal-400 shadow-[0_0_10px_var(--color-teal-400)]",
    tint: "from-teal-400/[0.09]",
    avatar: "from-teal-300 to-cyan-500 shadow-[0_8px_20px_-10px_var(--color-teal-400)]",
    glow: "hover:border-teal-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-teal-400)]",
    chip: "bg-accent-50 text-accent-700 ring-accent-200",
  },
  proposal_sent: {
    label: "Proposal sent",
    hint: "Waiting on their answer",
    dot: "bg-violet-400 shadow-[0_0_10px_var(--color-violet-400)]",
    tint: "from-violet-400/[0.09]",
    avatar: "from-violet-300 to-purple-500 shadow-[0_8px_20px_-10px_var(--color-violet-400)]",
    glow: "hover:border-violet-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-violet-400)]",
    chip: "bg-violet-50 text-violet-700 ring-violet-200",
  },
  negotiation: {
    label: "Negotiation",
    hint: "Agreeing scope and price",
    dot: "bg-amber-400 shadow-[0_0_10px_var(--color-amber-400)]",
    tint: "from-amber-400/[0.09]",
    avatar: "from-amber-300 to-orange-500 shadow-[0_8px_20px_-10px_var(--color-amber-400)]",
    glow: "hover:border-amber-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-amber-400)]",
    chip: "bg-sun-50 text-sun-700 ring-sun-100",
  },
  won: {
    label: "Won",
    hint: "Signed",
    dot: "bg-emerald-400 shadow-[0_0_10px_var(--color-emerald-400)]",
    tint: "from-emerald-400/[0.09]",
    avatar: "from-emerald-300 to-green-500 shadow-[0_8px_20px_-10px_var(--color-emerald-400)]",
    glow: "hover:border-emerald-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-emerald-400)]",
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  lost: {
    label: "Lost",
    hint: "Not this time",
    dot: "bg-slate-400 shadow-[0_0_10px_var(--color-slate-400)]",
    tint: "from-slate-400/[0.09]",
    avatar: "from-slate-300 to-slate-500 shadow-[0_8px_20px_-10px_var(--color-slate-400)]",
    glow: "hover:border-slate-400/45 hover:shadow-[0_18px_40px_-22px_var(--color-slate-400)]",
    chip: "bg-ink-50 text-ink-600 ring-ink-200",
  },
};

/** Stages a lead is still being worked in; won and lost are closed. */
export const OPEN_LEAD_STAGES: readonly LeadStage[] = ["new", "contacted", "proposal_sent", "negotiation"];

export const leadSourceLabels: Record<LeadSource, string> = {
  website: "Website",
  enquiry: "Contact enquiry",
  referral: "Referral",
  linkedin: "LinkedIn",
  email: "Email",
  phone: "Phone",
  event: "Event",
  other: "Other",
};

export const leadPriorityLabels: Record<LeadPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const leadPriorityTones: Record<LeadPriority, BadgeTone> = {
  low: "neutral",
  medium: "accent",
  high: "warning",
  urgent: "danger",
};

export const clientStatusLabels: Record<ClientStatus, string> = { active: "Active", inactive: "Inactive" };

export const clientHealthLabels: Record<ClientHealth, string> = { good: "Good", at_risk: "At risk", critical: "Critical" };

export const clientHealthTones: Record<ClientHealth, BadgeTone> = { good: "success", at_risk: "warning", critical: "danger" };

export const enquiryStatusLabels: Record<EnquiryStatus, string> = {
  new: "New",
  in_progress: "In progress",
  replied: "Replied",
  closed: "Closed",
  spam: "Spam",
};
