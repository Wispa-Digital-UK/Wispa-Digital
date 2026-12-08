import { CheckCircle2 } from "lucide-react";

/** Shown on an edit page right after the item was created (?saved=created). */
export function CreatedNotice({ show, label }: { show: boolean; label: string }) {
  if (!show) return null;
  return (
    <p className="mb-6 flex items-center gap-2 rounded-lg border border-success-600/20 bg-success-50 px-4 py-3 text-sm text-success-600" role="status">
      <CheckCircle2 className="size-4" aria-hidden="true" />
      {label} created. Keep editing, or go back to the list.
    </p>
  );
}
