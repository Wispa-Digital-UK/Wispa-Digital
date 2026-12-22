"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { NavFilter } from "@/components/admin/shell/NavFilter";
import { NavSection } from "@/components/admin/shell/NavSection";
import { usePinnedNav } from "@/hooks/usePinnedNav";
import { isNavItemActive } from "@/lib/admin-nav";
import type { AdminNavLinksProps, NavTip } from "@/types/admin";
import type { AdminNavGroup } from "@/types/config";

const PINNED = "Pinned";

/**
 * The admin's nav: a find box, the links pinned to the top, then the sections. Only the section holding the open
 * page starts open; a label click folds or unfolds one section until the page moves to another section. While the
 * find box has text, every matching link shows, sections open. On the icon rail every link shows as an icon.
 */
export function AdminNavLinks({ groups, counts, onNavigate }: AdminNavLinksProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pinned, togglePin] = usePinnedNav();
  const [filter, setFilter] = useState("");
  // Sections folded or unfolded by hand, kept only while the open page stays in the same section.
  const [flips, setFlips] = useState<{ owner?: string; labels: string[] }>({ labels: [] });
  // Fixed, so the nav's scroll container doesn't clip it; CSS shows it only on the icon rail.
  const [tip, setTip] = useState<NavTip | null>(null);
  const showTip = (link: HTMLElement, label: string) => {
    const box = link.getBoundingClientRect();
    setTip({ label, top: box.top + box.height / 2, left: box.right + 16 });
  };
  const hideTip = () => setTip(null);

  const activeGroup = groups.find((group) => group.items.some((item) => isNavItemActive(pathname, item)))?.label;
  const flipped = flips.owner === activeGroup ? flips.labels : [];
  const isOpen = (label: string) => (label === activeGroup || label === PINNED) !== flipped.includes(label);
  const toggle = (label: string) =>
    setFlips({ owner: activeGroup, labels: flipped.includes(label) ? flipped.filter((item) => item !== label) : [...flipped, label] });

  const term = filter.trim().toLowerCase();
  const shown: AdminNavGroup[] = term
    ? groups
        .map((group) => ({ ...group, items: group.items.filter((item) => `${item.label} ${group.label}`.toLowerCase().includes(term)) }))
        .filter((group) => group.items.length > 0)
    : groups;
  const items = groups.flatMap((group) => group.items);
  const pinnedItems = pinned.map((href) => items.find((item) => item.href === href)).filter((item) => item !== undefined);

  const navigate = () => {
    setFilter("");
    onNavigate?.();
  };
  const openFirstMatch = () => {
    const first = shown[0]?.items[0];
    if (!term || !first) return;
    navigate();
    router.push(first.href);
  };

  const section = (group: AdminNavGroup, open: boolean, className?: string) => (
    <NavSection
      key={group.label}
      group={group}
      counts={counts}
      pathname={pathname}
      open={open}
      onToggle={() => toggle(group.label)}
      pinned={pinned}
      onPin={togglePin}
      onNavigate={navigate}
      onTip={showTip}
      onTipEnd={hideTip}
      className={className}
    />
  );

  return (
    <nav aria-label="Admin">
      <NavFilter value={filter} onChange={setFilter} onSubmit={openFirstMatch} />
      {/* Pinned links repeat links below, so the icon rail leaves them out. */}
      {!term && pinnedItems.length ? section({ label: PINNED, items: pinnedItems }, isOpen(PINNED), "collapsed:hidden") : null}
      {shown.map((group) => section(group, term ? true : isOpen(group.label)))}
      {term && shown.length === 0 ? <p className="px-3 py-2 text-[13px] text-slate-500">No section matches “{filter.trim()}”.</p> : null}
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
