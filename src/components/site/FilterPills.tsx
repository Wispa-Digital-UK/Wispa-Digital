import { cn } from "@/lib/utils";
import type { FilterPillsProps } from "@/types/site";

const pill =
  "inline-flex h-11 flex-none cursor-pointer items-center gap-2.5 rounded-full pr-2 pl-4.5 text-[14.5px] leading-none font-medium transition-[background-color,color,box-shadow] duration-350 ease-out-expo";

/** A row of toggle pills, each with a count, choosing what a list shows. On phones the row scrolls sideways. */
export function FilterPills({ label, options, value, onChange }: FilterPillsProps) {
  return (
    <div
      className="mb-[clamp(32px,4vw,52px)] flex flex-wrap gap-2.5 max-sm:-mx-(--gut) max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-(--gut) max-sm:pt-0.5 max-sm:pb-2 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label={label}
      data-reveal
    >
      {options.map((o) => {
        const on = value === o.label;
        return (
          <button
            key={o.label}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.label)}
            className={cn(
              pill,
              on ? "bg-fg text-canvas" : "text-fg-2 shadow-[inset_0_0_0_1px_var(--line-2)] hover:text-fg hover:shadow-[inset_0_0_0_1px_var(--fg)]",
            )}
          >
            {o.label}
            <small
              className={cn(
                "grid h-7 min-w-7 place-items-center rounded-full px-2 text-xs leading-none font-semibold",
                on ? "bg-accent text-accent-ink" : "bg-surface-2 text-fg-2",
              )}
            >
              {o.count}
            </small>
          </button>
        );
      })}
    </div>
  );
}
