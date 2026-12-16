import { Columns3, List } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ViewSwitchProps } from "@/types/admin";

const views = [
  { value: "board", label: "Board", icon: Columns3 },
  { value: "list", label: "List", icon: List },
] as const;

/** Board or list: two links styled as a segmented control, keeping the filters. */
export function ViewSwitch({ view, hrefs }: ViewSwitchProps) {
  return (
    <nav aria-label="View" className="inline-flex h-10 items-center gap-1 rounded-full bg-card p-1 shadow-soft ring-1 ring-line">
      {views.map(({ value, label, icon: Icon }) => (
        <Link
          key={value}
          href={hrefs[value]}
          aria-current={view === value ? "page" : undefined}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-150",
            view === value ? "bg-teal-400 text-on-accent shadow-[0_0_16px_rgb(45_212_191/0.35)]" : "text-ink-600 hover:text-ink-950",
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
