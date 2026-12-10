import { CheckCircle2 } from "lucide-react";
import type { CreatedNoticeProps } from "@/types/admin";

/** Shown on an edit page right after the item was created (?saved=created). */
export function CreatedNotice({ show, label }: CreatedNoticeProps) {
  if (!show) return null;
  return (
    <p
      className="mb-6 flex animate-fade-in items-center gap-2.5 rounded-card bg-success-50 px-4 py-3 text-sm text-success-700 ring-1 ring-success-600/20 ring-inset"
      role="status"
    >
      <CheckCircle2 className="size-4 shrink-0 text-success-600" aria-hidden="true" />
      <span>
        <span className="font-medium">{label} created.</span> Keep editing, or go back to the list.
      </span>
    </p>
  );
}
