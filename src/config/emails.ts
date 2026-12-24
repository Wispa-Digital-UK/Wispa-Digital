import type { EmailKind } from "@/types/models/email";
import type { BadgeTone } from "@/types/ui";

export const emailKindLabels: Record<EmailKind, string> = {
  reply: "Email",
  proposal: "Proposal",
  invoice: "Invoice",
  reminder: "Reminder",
  auto_reply: "Auto-reply",
  enquiry_alert: "Team alert",
  digest: "Progress digest",
  meeting: "Meeting",
  deliverable: "Deliverable",
  team_alert: "Team alert",
  message: "New message",
  team_request: "Team request",
  meeting_reminder: "Meeting reminder",
  candidate: "Candidate",
  interview: "Interview",
  interview_reminder: "Interview reminder",
};

export const emailKindTones: Record<EmailKind, BadgeTone> = {
  reply: "neutral",
  proposal: "accent",
  invoice: "success",
  reminder: "warning",
  auto_reply: "neutral",
  enquiry_alert: "neutral",
  digest: "accent",
  meeting: "accent",
  deliverable: "success",
  team_alert: "neutral",
  message: "accent",
  team_request: "neutral",
  meeting_reminder: "warning",
  candidate: "accent",
  interview: "accent",
  interview_reminder: "warning",
};

/** A conversation emails each side at most once in this many minutes, however many messages follow. */
export const MESSAGE_EMAIL_GAP_MINUTES = 30;

/** How long before a meeting the team added by hand its reminder goes out. */
export const MEETING_REMINDER_HOURS = 24;
