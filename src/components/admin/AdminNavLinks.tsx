"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { NavSection } from "@/components/admin/shell/NavSection";
import { useClosedNavSections } from "@/hooks/useClosedNavSections";
import type { AdminNavLinksProps, NavTip } from "@/types/admin";

/** The admin's nav sections, each foldable and remembered, with the icon rail's label tooltip. */
export function AdminNavLinks({ groups, counts, onNavigate }: AdminNavLinksProps) {
  const pathname = usePathname();
  const [closed, toggle] = useClosedNavSections();
  // Fixed, so the nav's scroll container doesn't clip it; CSS shows it only on the icon rail.
  const [tip, setTip] = useState<NavTip | null>(null);
  const showTip = (link: HTMLElement, label: string) => {
    const box = link.getBoundingClientRect();
    setTip({ label, top: box.top + box.height / 2, left: box.right + 16 });
  };
  const hideTip = () => setTip(null);

  return (
    <nav aria-label="Admin">
      {groups.map((group) => (
        <NavSection
          key={group.label}
          group={group}
          counts={counts}
          pathname={pathname}
          open={!closed.includes(group.label)}
          onToggle={() => toggle(group.label)}
          onNavigate={onNavigate}
          onTip={showTip}
          onTipEnd={hideTip}
        />
      ))}
      {tip ? (
        <span
          aria-hidden="true"
          style={{ top: tip.top, left: tip.left }}
          className="pointer-events-none fixed z-50 hidden -translate-y-1/2 animate-fade-in rounded-lg border border-teal-400/25 bg-[#0D1318] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-100 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.7)] collapsed:block"
        >
          {tip.label}
        </span>
      ) : null}
    </nav>
  );
}
