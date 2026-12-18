import type { EmailKind } from "@/types/models/email";
import type { BadgeTone } from "@/types/ui";

export const emailKindLabels: Record<EmailKind, string> = {
  reply: "Email",
  proposal: "Proposal",
  invoice: "Invoice",
  reminder: "Reminder",
  auto_reply: "Auto-reply",
  enquiry_alert: "Team alert",
};

export const emailKindTones: Record<EmailKind, BadgeTone> = {
  reply: "neutral",
  proposal: "accent",
  invoice: "success",
  reminder: "warning",
  auto_reply: "neutral",
  enquiry_alert: "neutral",
};
