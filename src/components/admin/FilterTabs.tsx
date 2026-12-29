import Link from "next/link";
import { segmentActiveClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { FilterTabsProps } from "@/types/admin";

/** Link-based filter tabs (state lives in the URL, so it's shareable). */
export function FilterTabs({ tabs, label, className }: FilterTabsProps) {
  return (
    <div className={cn("border-b border-line px-4 py-3 sm:px-5", className)}>
      <nav aria-label={label} className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-ink-100 p-0.5">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "inline-flex h-7 items-center rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
              tab.active ? segmentActiveClasses : "text-ink-500 hover:text-ink-900",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
