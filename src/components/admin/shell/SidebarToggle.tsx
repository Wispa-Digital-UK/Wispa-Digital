"use client";

import { ChevronLeft } from "lucide-react";
import { useRef } from "react";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { useSidebarEdgeTop } from "@/hooks/useSidebarEdgeTop";
import { cn } from "@/lib/utils";
import type { SidebarToggleProps } from "@/types/admin";

/**
 * The round button set into the sidebar's right edge. It rides level with the open page's nav item (and the item
 * under the pointer), and folds the sidebar to an icon rail or opens it again. A ring in the page colour cuts the
 * notch it sits in. Render it as a direct child of the sidebar's <aside>.
 */
export function SidebarToggle({ className }: SidebarToggleProps) {
  const [collapsed, toggle] = useSidebarCollapsed();
  const ref = useRef<HTMLButtonElement>(null);
  const top = useSidebarEdgeTop(ref);
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <button
      ref={ref}
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      style={{ top: top ?? undefined }}
      className={cn(
        "absolute top-12 right-3 z-10 grid size-9 translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-night text-white",
        "shadow-[0_0_0_6px_var(--paper),0_0_22px_-4px_rgb(92_227_223/0.5)] ring-1 ring-accent-400/45 ring-inset",
        "transition-[top,background-color,color,opacity] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] hover:bg-accent-400 hover:text-on-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-400",
        top === null && "opacity-0",
        className,
      )}
    >
      <ChevronLeft className="size-4 transition-transform duration-300 collapsed:rotate-180" strokeWidth={2.25} aria-hidden="true" />
    </button>
  );
}
