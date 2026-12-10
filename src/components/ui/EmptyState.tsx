import { Inbox } from "lucide-react";
import type { EmptyStateProps } from "@/types/ui";

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="relative mb-5" aria-hidden="true">
        <span className="absolute inset-0 -m-2 rounded-2xl bg-accent-50 ring-1 ring-accent-100" />
        <span className="relative grid size-11 place-items-center rounded-xl border border-line bg-card text-accent-600 shadow-soft">
          <Inbox className="size-5" strokeWidth={1.75} />
        </span>
      </div>
      <p className="font-display text-[15px] font-semibold text-ink-950">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm leading-6 text-ink-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
