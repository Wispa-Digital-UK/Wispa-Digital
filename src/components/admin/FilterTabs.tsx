import Link from "next/link";
import { cn } from "@/lib/utils";

export interface FilterTab {
  label: string;
  href: string;
  active: boolean;
}

/** Link-based filter tabs (state lives in the URL, so it's shareable). */
export function FilterTabs({ tabs, label }: { tabs: FilterTab[]; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 border-b border-ink-100 px-3 pt-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-[13px] font-medium transition-colors",
            tab.active ? "border-accent-600 text-ink-950" : "border-transparent text-ink-500 hover:text-ink-900",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
