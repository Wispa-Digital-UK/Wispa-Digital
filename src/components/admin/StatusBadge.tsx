import { Badge, type BadgeTone } from "@/components/ui/Badge";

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
  editor: "neutral",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={tones[status] ?? "neutral"}>{label ?? status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}
