import { Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MatchNoticeProps } from "@/types/screening";

export function MatchNotice({ tone, children }: MatchNoticeProps) {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl px-3.5 py-3 text-[13px] leading-5 ring-1 ring-inset",
        tone === "warning" ? "bg-warning-50 text-warning-700 ring-warning-600/20" : "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.08]",
      )}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
