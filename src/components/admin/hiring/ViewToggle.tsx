import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ViewToggleProps } from "@/types/hiring";

const item = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 [&_svg]:size-4";

/** Two or more ways to see the same records (table or board, list or calendar), filters kept, as links. */
export function ViewToggle({ label, current, options }: ViewToggleProps) {
  return (
    <nav aria-label={label} className="inline-flex gap-1 rounded-xl bg-ink-950/[0.04] p-1 ring-1 ring-ink-950/[0.06] ring-inset">
      {options.map(({ value, label: text, href, icon: Icon }) => (
        <Link
          key={value}
          href={href}
          aria-current={current === value ? "page" : undefined}
          className={cn(item, current === value ? "bg-card text-ink-950 shadow-soft" : "text-ink-600 hover:text-ink-950")}
        >
          <Icon aria-hidden="true" /> {text}
        </Link>
      ))}
    </nav>
  );
}
