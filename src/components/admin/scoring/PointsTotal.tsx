import { CircleCheck, CircleDashed } from "lucide-react";
import { pointsNote } from "@/lib/scoring-setup";
import { cn } from "@/lib/utils";
import type { PointsTotalProps } from "@/types/scoring";

/** "92 of 100 points used. Add 8 more." */
export function PointsTotal({ used, of }: PointsTotalProps) {
  const complete = used === of;
  const Icon = complete ? CircleCheck : CircleDashed;
  return (
    <p className={cn("flex items-center gap-1.5 text-[13px] font-medium tabular-nums", complete ? "text-success-700" : "text-warning-700")} role="status">
      <Icon className="size-4 shrink-0" aria-hidden="true" /> {pointsNote(used, of)}
    </p>
  );
}
