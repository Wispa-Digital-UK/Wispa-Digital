"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { portalSignOutAction } from "@/app/portal/actions";
import { usePopover } from "@/hooks/usePopover";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { PortalProfileMenuProps } from "@/types/portal";

const itemClass =
  "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-ink-700 transition-colors duration-150 hover:bg-paper hover:text-ink-950 focus-visible:outline-offset-0";

/** The top bar's avatar button and its menu: who is signed in, for which company, their profile and sign out. */
export function PortalProfileMenu({ name, email, clientName }: PortalProfileMenuProps) {
  const { open, setOpen, root, button } = usePopover();
  const menuId = useId();
  const avatar = initials(name) || "C";

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 items-center gap-3 rounded-full border border-line bg-card py-1 pr-3 pl-1 shadow-soft transition-colors duration-150 hover:border-ink-200"
      >
        <span className="grid size-9 place-items-center rounded-full bg-linear-to-br from-sun-400 to-accent-400 text-xs font-semibold text-on-accent" aria-hidden="true">
          {avatar}
        </span>
        <span className="text-left leading-tight max-md:sr-only">
          <span className="block text-[13px] font-semibold text-ink-950">{name}</span>
          <span className="block text-[11px] text-ink-500">{clientName}</span>
        </span>
        <ChevronDown className={cn("size-4 text-ink-400 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        <span className="sr-only">Account menu</span>
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute top-[calc(100%+10px)] right-0 z-40 w-72 origin-top-right animate-fade-in rounded-3xl border border-line bg-card/95 p-2 shadow-lift backdrop-blur-xl"
      >
        <div className="rounded-2xl bg-linear-to-br from-accent-50 to-sun-50 p-3">
          <p className="truncate text-sm font-semibold text-ink-950">{name}</p>
          <p className="truncate text-xs text-ink-500">{email}</p>
          <p className="mt-1 truncate text-xs font-medium text-accent-700">{clientName}</p>
        </div>
        <div className="mt-1.5 border-t border-line pt-1.5">
          <Link href="/portal/profile" className={itemClass} onClick={() => setOpen(false)}>
            <UserRound className="size-4 text-ink-400" aria-hidden="true" /> Account
          </Link>
          <form action={portalSignOutAction}>
            <button type="submit" className={cn(itemClass, "text-danger-600 hover:bg-danger-50 hover:text-danger-700")}>
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
