"use client";

import { Badge } from "@/components/ui/Badge";
import { capitalize } from "@/lib/text";
import type { StatusBadgeProps } from "@/types/admin";
import type { BadgeTone } from "@/types/ui";

const tones: Record<string, BadgeTone> = {
  published: "success",
  open: "success",
  handled: "success",
  reviewed: "success",
  live: "success",
  scheduled: "accent",
  new: "warning",
  draft: "neutral",
  hidden: "neutral",
  closed: "neutral",
  owner: "accent",
  admin: "warning",
  hr: "success",
  editor: "neutral",
  // Hiring stages.
  shortlisted: "accent",
  interviewing: "warning",
  selected: "success",
  rejected: "neutral",
  // Activity log actions.
  create: "success",
  publish: "success",
  upload: "accent",
  update: "accent",
  delete: "danger",
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <Badge tone={tones[status] ?? "neutral"} dot>
      {label ?? capitalize(status)}
    </Badge>
  );
}
