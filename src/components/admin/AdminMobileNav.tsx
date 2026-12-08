"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AdminNavLinks } from "@/components/admin/AdminNavLinks";
import { Logo } from "@/components/ui/Logo";
import type { AdminNavGroup } from "@/config/admin-nav";

/** Slide-over navigation for small screens, built on <dialog>. */
export function AdminMobileNav({ groups }: { groups: AdminNavGroup[] }) {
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
        className="grid size-9 place-items-center rounded-lg text-ink-700 hover:bg-ink-100 lg:hidden"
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
        className="m-0 h-dvh max-h-dvh w-72 max-w-[85vw] bg-ink-950 p-0 backdrop:bg-ink-950/60"
      >
        <div className="flex h-full flex-col overflow-y-auto px-3 py-4">
          <div className="mb-6 flex items-center justify-between px-3">
            <Logo tone="light" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-ink-300 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <AdminNavLinks groups={groups} onNavigate={() => setOpen(false)} />
        </div>
      </dialog>
    </>
  );
}
