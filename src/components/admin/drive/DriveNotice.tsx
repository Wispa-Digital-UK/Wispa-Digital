import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DriveNoticeProps } from "@/types/drive";

const looks = {
  success: { Icon: CircleCheck, box: "bg-success-50 ring-success-500/25", icon: "text-success-600" },
  warning: { Icon: TriangleAlert, box: "bg-warning-50 ring-warning-500/25", icon: "text-warning-600" },
  danger: { Icon: CircleAlert, box: "bg-danger-50 ring-danger-500/25", icon: "text-danger-600" },
};

/** News about the backup that shouldn't be missed. */
export function DriveNotice({ tone, children }: DriveNoticeProps) {
  const { Icon, box, icon } = looks[tone];
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-ink-800 ring-1 ring-inset", box)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", icon)} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
