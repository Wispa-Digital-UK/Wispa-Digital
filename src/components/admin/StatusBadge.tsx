"use client";

import { Badge } from "@/components/ui/Badge";
import { humanize } from "@/lib/text";
import type { StatusBadgeProps } from "@/types/admin";
import type { BadgeTone } from "@/types/ui";

const tones: Record<string, BadgeTone> = {
  published: "success",
  open: "success",
  reviewed: "success",
  live: "success",
  scheduled: "accent",
  new: "warning",
  draft: "neutral",
  hidden: "neutral",
  closed: "neutral",
  in_progress: "accent",
  replied: "success",
  spam: "danger",
  // Admin roles and account states.
  admin: "warning",
  manager: "accent",
  hr: "success",
  editor: "neutral",
  seo: "accent",
  active: "success",
  invited: "warning",
  suspended: "danger",
  expired: "danger",
  inactive: "neutral",
  // Sales stages.
  contacted: "accent",
  proposal_sent: "accent",
  negotiation: "warning",
  won: "success",
  lost: "neutral",
  // Hiring stages.
  shortlisted: "accent",
  interviewing: "warning",
  selected: "success",
  rejected: "neutral",
  // Proposals and invoices.
  sent: "accent",
  viewed: "warning",
  accepted: "success",
  overdue: "danger",
  paid: "success",
  cancelled: "neutral",
  // Activity log actions.
  create: "success",
  publish: "success",
  unpublish: "neutral",
  upload: "accent",
  update: "accent",
  delete: "danger",
  archive: "neutral",
  restore: "success",
  status: "accent",
  assign: "accent",
  convert: "success",
  note: "neutral",
  invite: "accent",
  suspend: "danger",
  activate: "success",
  deactivate: "neutral",
  pause: "warning",
  close: "neutral",
  reopen: "success",
  download: "neutral",
  paused: "warning",
  permissions: "warning",
  send: "accent",
  remind: "warning",
  duplicate: "accent",
  payment: "success",
  cancel: "danger",
  respond: "success",
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <Badge tone={tones[status] ?? "neutral"} dot>
      {label ?? humanize(status)}
    </Badge>
  );
}
