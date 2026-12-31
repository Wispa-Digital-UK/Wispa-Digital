"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import type { MilestoneTabsProps } from "@/types/admin";

/** Open milestones and finished ones, each on its own tab. */
export function MilestoneTabs({ open, done }: MilestoneTabsProps) {
  const id = useId();
  const [tab, setTab] = useState<"open" | "done">(open.count || !done.count ? "open" : "done");
  const tabs = [
    { key: "open", label: "Open", ...open },
    { key: "done", label: "Done", ...done },
  ] as const;
  return (
    <>
      <div role="tablist" aria-label="Milestones" className="mb-4 flex gap-2">
        {tabs.map(({ key, label, count }) => (
          <button
            key={key}
            id={`${id}-${key}`}
            type="button"
            role="tab"
            aria-selected={tab === key}
            aria-controls={`${id}-${key}-panel`}
            onClick={() => setTab(key)}
            className={cn("inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium ring-1 transition-colors duration-150 ring-inset", tab === key ? "pill-active" : "pill-idle")}
          >
            {label} <span className="tabular-nums opacity-70">{count}</span>
          </button>
        ))}
      </div>
      {tabs.map(({ key, list }) => (
        <div key={key} id={`${id}-${key}-panel`} role="tabpanel" aria-labelledby={`${id}-${key}`} hidden={tab !== key}>
          {list}
        </div>
      ))}
    </>
  );
}
