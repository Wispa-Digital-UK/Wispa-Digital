import { padNumber } from "@/lib/case-sections";
import { itemNumberClasses } from "@/lib/site-classes";
import { cn } from "@/lib/utils";
import type { CaseNumberedListProps } from "@/types/site";

/** A ruled, numbered list, read like the index of a drawing set. Long lists fall into two columns; each row's rule draws in. */
export function CaseNumberedList({ items, size = "md", columns, label, className }: CaseNumberedListProps) {
  const cols = columns ?? (items.length > 5 ? 2 : 1);
  const large = size === "lg";
  return (
    <ol
      aria-label={label}
      className={cn(
        "grid",
        // Each column draws its own top rule, so the lines break at the gap between columns.
        cols === 2
          ? "grid-cols-2 gap-x-[clamp(20px,2.4vw,40px)] max-xs:grid-cols-1 [&>li:nth-child(-n+2)]:border-t max-xs:[&>li:nth-child(2)]:border-t-0"
          : "grid-cols-1 [&>li:first-child]:border-t",
        className,
      )}
    >
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className={cn(
            "group relative grid items-baseline gap-4 border-line-2 transition-colors duration-500",
            large ? "grid-cols-[clamp(56px,6vw,100px)_minmax(0,1fr)] py-[clamp(22px,2.4vw,36px)]" : "grid-cols-[44px_minmax(0,1fr)] py-[clamp(14px,1.3vw,20px)]",
          )}
          data-reveal
        >
          <span className={itemNumberClasses}>{padNumber(index + 1)}</span>
          <span
            className={cn(
              "transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5",
              large ? "font-display text-[clamp(24px,2.5vw,44px)] leading-[1.1] font-semibold tracking-[-0.035em]" : "text-[clamp(16px,1.15vw,20px)] leading-[1.35] font-medium",
            )}
          >
            {item}
          </span>
          {/* The row's rule, drawn across as it scrolls in (CaseMotion); a plain line until then. */}
          <span aria-hidden="true" data-case-rule className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-line-2" />
        </li>
      ))}
    </ol>
  );
}
