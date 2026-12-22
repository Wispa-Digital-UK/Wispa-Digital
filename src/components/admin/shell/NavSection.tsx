import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { NavItem } from "@/components/admin/shell/NavItem";
import { isNavItemActive } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import type { NavSectionProps } from "@/types/admin";

/**
 * One labelled group of sidebar links. Its label folds the group shut; a folded group that holds the open page
 * keeps a teal dot, and one with something waiting shows the total so nothing hides behind the fold. On the icon rail
 * the label becomes a short rule and every link shows.
 */
export function NavSection({ group, counts, pathname, open, onToggle, pinned, onPin, onNavigate, onTip, onTipEnd, className }: NavSectionProps) {
  const listId = useId();
  const holdsActive = group.items.some((item) => isNavItemActive(pathname, item));
  const waiting = group.items.reduce((total, item) => total + (item.badge ? (counts?.[item.badge] ?? 0) : 0), 0);
  const foldedWaiting = !open && waiting > 0;
  return (
    <div className={cn("mt-6 first:mt-0 collapsed:mt-3", className)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={listId}
        className="group flex w-full items-center gap-2 rounded-lg px-3 py-1 text-[10.5px] font-semibold tracking-wider text-slate-500 uppercase transition-colors duration-150 hover:text-slate-300 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-300 collapsed:hidden"
      >
        {group.label}
        {!open && holdsActive ? <span className="size-1.5 rounded-full bg-teal-300 shadow-[0_0_8px_rgb(45_212_191/0.9)]" aria-hidden="true" /> : null}
        {foldedWaiting ? (
          <span className="ml-auto rounded-full bg-teal-400/15 px-1.5 text-[10px] font-semibold tracking-normal text-teal-300 tabular-nums ring-1 ring-teal-300/25 ring-inset">
            {waiting > 99 ? "99+" : waiting}
            <span className="sr-only"> waiting</span>
          </span>
        ) : null}
        <ChevronDown className={cn("size-3.5 transition-transform duration-200", !foldedWaiting && "ml-auto", !open && "-rotate-90")} aria-hidden="true" />
      </button>
      <span className="mx-auto mb-3 hidden h-px w-6 bg-white/10 collapsed:block" aria-hidden="true" />
      <ul id={listId} className={cn("mt-1.5 animate-fade-in space-y-1 collapsed:mt-0 collapsed:block", !open && "hidden")}>
        {group.items.map((item) => (
          <NavItem
            key={item.href}
            item={item}
            active={isNavItemActive(pathname, item)}
            count={item.badge ? counts?.[item.badge] : undefined}
            pinned={pinned.includes(item.href)}
            onPin={() => onPin(item.href)}
            onNavigate={onNavigate}
            onTip={onTip}
            onTipEnd={onTipEnd}
          />
        ))}
      </ul>
    </div>
  );
}
