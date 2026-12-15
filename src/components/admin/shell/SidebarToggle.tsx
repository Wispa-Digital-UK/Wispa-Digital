"use client";

import { ChevronLeft } from "lucide-react";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { cn } from "@/lib/utils";
import type { SidebarToggleProps } from "@/types/admin";

/** The round button in the sidebar's header that folds it to an icon rail and opens it again. */
export function SidebarToggle({ className }: SidebarToggleProps) {
  const [collapsed, toggle] = useSidebarCollapsed();
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-expanded={!collapsed}
      title={label}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full border border-teal-400/40 bg-[#0D1318] text-slate-200 shadow-[0_0_16px_-4px_rgb(45_212_191/0.55)]",
        "transition-[background-color,border-color,color] duration-200 hover:border-teal-300 hover:bg-teal-400 hover:text-on-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300",
        className,
      )}
    >
      <ChevronLeft className="size-4 transition-transform duration-200 collapsed:rotate-180" strokeWidth={2.25} aria-hidden="true" />
    </button>
  );
}
