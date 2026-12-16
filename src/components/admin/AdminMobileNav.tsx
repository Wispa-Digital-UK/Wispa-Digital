"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AdminNavLinks } from "@/components/admin/AdminNavLinks";
import { Logo } from "@/components/ui/Logo";
import type { AdminMobileNavProps } from "@/types/admin";

/** Slide-over navigation for small screens, built on <dialog>. */
export function AdminMobileNav({ groups, counts, footer }: AdminMobileNavProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid size-9 place-items-center rounded-lg text-ink-700 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-950 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === ref.current) setOpen(false);
        }}
        aria-label="Navigation"
        className="bg-sidebar m-0 h-dvh max-h-dvh w-72 max-w-[85vw] p-0 shadow-lift backdrop:bg-night/50 backdrop:backdrop-blur-sm open:animate-slide-in"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between px-5">
            <Logo tone="light" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="-mr-1.5 grid size-8 place-items-center rounded-lg text-ink-300 transition-colors duration-150 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pt-2 pb-6">
            <AdminNavLinks groups={groups} counts={counts} onNavigate={() => setOpen(false)} />
          </div>
          {footer ? (
            // Close the drawer when a footer link (Account) is followed.
            <div
              className="border-t border-white/[0.06] p-3"
              onClick={(event) => {
                if ((event.target as HTMLElement).closest("a")) setOpen(false);
              }}
            >
              {footer}
            </div>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
