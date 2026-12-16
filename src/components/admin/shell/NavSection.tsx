import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { NavItem } from "@/components/admin/shell/NavItem";
import { isNavItemActive } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import type { NavSectionProps } from "@/types/admin";

/**
 * One labelled group of sidebar links. Its label folds the group shut; a folded group that holds the open page
 * keeps a teal dot. On the icon rail the label becomes a short rule and every link shows.
 */
export function NavSection({ group, counts, pathname, open, onToggle, onNavigate, onTip, onTipEnd }: NavSectionProps) {
  const listId = useId();
  const holdsActive = group.items.some((item) => isNavItemActive(pathname, item.href));
  return (
    <div className="mt-6 first:mt-0 collapsed:mt-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={listId}
        className="group flex w-full items-center gap-2 rounded-lg px-3 py-1 text-[10.5px] font-semibold tracking-wider text-slate-500 uppercase transition-colors duration-150 hover:text-slate-300 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-300 collapsed:hidden"
      >
        {group.label}
        {!open && holdsActive ? <span className="size-1.5 rounded-full bg-teal-300 shadow-[0_0_8px_rgb(45_212_191/0.9)]" aria-hidden="true" /> : null}
        <ChevronDown className={cn("ml-auto size-3.5 transition-transform duration-200", !open && "-rotate-90")} aria-hidden="true" />
      </button>
      <span className="mx-auto mb-3 hidden h-px w-6 bg-white/10 collapsed:block" aria-hidden="true" />
      <ul id={listId} className={cn("mt-1.5 animate-fade-in space-y-1 collapsed:mt-0 collapsed:block", !open && "hidden")}>
        {group.items.map((item) => (
          <NavItem
            key={item.href}
            item={item}
            active={isNavItemActive(pathname, item.href)}
            count={item.badge ? counts?.[item.badge] : undefined}
            onNavigate={onNavigate}
            onTip={onTip}
            onTipEnd={onTipEnd}
          />
        ))}
      </ul>
    </div>
  );
}
