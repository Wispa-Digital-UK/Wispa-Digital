"use client";

import { ArrowUpRight, ChevronDown, KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOutAction } from "@/app/admin/actions";
import { roleLabels, roleSummaries } from "@/lib/permissions";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { AdminProfileMenuProps } from "@/types/admin";

const itemClass =
  "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-ink-700 transition-colors duration-150 hover:bg-paper hover:text-ink-950 focus-visible:outline-offset-0";

/** The top bar's avatar button and its menu: who is signed in, their role, account, the site and sign out. */
export function AdminProfileMenu({ name, email, role }: AdminProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const avatar = initials(name) || "A";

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
        <span className="text-left leading-tight max-xl:sr-only">
          <span className="block text-[13px] font-semibold text-ink-950">{name}</span>
          <span className="block text-[11px] text-ink-500">{roleLabels[role]}</span>
        </span>
        <ChevronDown className={cn("size-4 text-ink-400 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        <span className="sr-only">Account menu</span>
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute top-[calc(100%+10px)] right-0 z-40 w-72 origin-top-right animate-fade-in rounded-3xl border border-line bg-card/95 p-2 shadow-lift backdrop-blur-xl"
      >
        <div className="flex items-center gap-3 rounded-2xl bg-linear-to-br from-accent-50 to-sun-50 p-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-sun-400 to-accent-400 text-sm font-semibold text-on-accent" aria-hidden="true">
            {avatar}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-950">{name}</p>
            <p className="truncate text-xs text-ink-500">{email}</p>
          </div>
        </div>
        <p className="px-3 pt-3 pb-2 text-xs text-ink-500">
          <span className="font-semibold text-accent-700">{roleLabels[role]}</span> · {roleSummaries[role]}
        </p>
        <div className="border-t border-line pt-1.5">
          <Link href="/admin/account" className={itemClass} onClick={() => setOpen(false)}>
            <KeyRound className="size-4 text-ink-400" aria-hidden="true" /> Account and password
          </Link>
          <a href="/" target="_blank" rel="noreferrer" className={itemClass}>
            <ArrowUpRight className="size-4 text-ink-400" aria-hidden="true" /> View website
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <form action={signOutAction}>
            <button type="submit" className={cn(itemClass, "text-danger-600 hover:bg-danger-50 hover:text-danger-700")}>
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
