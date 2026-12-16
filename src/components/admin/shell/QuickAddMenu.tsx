"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { adminIcons } from "@/components/admin/admin-icons";
import { usePopover } from "@/hooks/usePopover";
import { cn } from "@/lib/utils";
import type { QuickAddMenuProps } from "@/types/admin";

const rowClass = "flex h-11 w-full items-center gap-3 rounded-2xl px-3 text-[13px] font-medium";

/** The top bar's "+" button: a short menu for creating the things people add most. */
export function QuickAddMenu({ items }: QuickAddMenuProps) {
  const { open, setOpen, root, button } = usePopover();
  const menuId = useId();
  if (items.length === 0) return null;

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-linear-to-r from-teal-400 to-cyan-400 pr-4 pl-3 text-[13px] font-semibold text-on-accent shadow-[0_8px_24px_-10px_rgb(45_212_191/0.7)] transition-shadow duration-200 hover:shadow-[0_10px_30px_-8px_rgb(45_212_191/0.85)] max-lg:size-11 max-lg:justify-center max-lg:p-0"
      >
        <Plus className={cn("size-4 transition-transform duration-200", open && "rotate-45")} strokeWidth={2.25} aria-hidden="true" />
        <span className="max-lg:sr-only">Quick add</span>
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute top-[calc(100%+10px)] right-0 z-40 w-64 origin-top-right animate-fade-in rounded-3xl border border-line bg-card/95 p-2 shadow-lift backdrop-blur-xl"
      >
        <p className="px-3 pt-1.5 pb-2 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">Create</p>
        <ul>
          {items.map((item) => {
            const Icon = adminIcons[item.icon];
            return (
              <li key={item.label}>
                {item.soon ? (
                  <span className={cn(rowClass, "cursor-not-allowed text-ink-400")} aria-disabled="true">
                    <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    {item.label}
                    <span className="ml-auto rounded-full bg-ink-50 px-2 py-0.5 text-[10px] font-semibold text-ink-500 ring-1 ring-line ring-inset">{item.soon}</span>
                  </span>
                ) : (
                  <Link href={item.href} onClick={() => setOpen(false)} className={cn(rowClass, "text-ink-700 transition-colors duration-150 hover:bg-paper hover:text-ink-950")}>
                    <span className="grid size-7 place-items-center rounded-lg bg-accent-50 text-accent-700" aria-hidden="true">
                      <Icon className="size-3.5" strokeWidth={2} />
                    </span>
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
