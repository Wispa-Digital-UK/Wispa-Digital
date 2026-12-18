import { cn, slugify } from "@/lib/utils";
import type { ChartCardProps } from "@/types/analytics";

/** A titled card around one chart. Kept whole on a printed page. */
export function ChartCard({ title, description, children, className }: ChartCardProps) {
  const id = `chart-${slugify(title)}`;
  return (
    <section
      aria-labelledby={id}
      className={cn("flex min-w-0 flex-col rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset sm:p-7 print:break-inside-avoid print:shadow-none", className)}
    >
      <div className="mb-5">
        <h2 id={id} className="text-lg">
          {title}
        </h2>
        {description ? <p className="mt-1 text-sm text-ink-500">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
