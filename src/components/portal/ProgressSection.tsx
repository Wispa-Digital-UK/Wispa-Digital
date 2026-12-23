import { cn } from "@/lib/utils";
import type { ProgressSectionProps } from "@/types/portal";

/** One part of the "Latest progress" card: a small heading with its icon, then the list under it. */
export function ProgressSection({ icon: Icon, tone, title, children }: ProgressSectionProps) {
  return (
    <section className="min-w-0">
      <h3 className="flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-ink-500 uppercase">
        <Icon className={cn("size-4", tone)} aria-hidden="true" />
        {title}
      </h3>
      <ul className="mt-2.5 space-y-3">{children}</ul>
    </section>
  );
}
