import { KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/admin/actions";
import { roleLabels } from "@/lib/permissions";
import { initials } from "@/lib/text";
import type { AdminUserMenuProps } from "@/types/admin";

const actionClass =
  "inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-ink-300 transition-colors duration-150 " +
  "hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-300";

/** Signed-in admin's name, role, account link and sign out (sidebar footer). */
export function AdminUserMenu({ actor }: AdminUserMenuProps) {
  return (
    <div className="rounded-2xl bg-white/[0.05] p-2 ring-1 ring-white/[0.08] ring-inset backdrop-blur collapsed:bg-transparent collapsed:p-0 collapsed:ring-0">
      <div className="flex items-center gap-3 px-1 py-1 collapsed:justify-center collapsed:px-0">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-sun-400 to-accent-400 text-xs font-semibold text-on-accent ring-2 ring-white/15"
          aria-hidden="true"
        >
          {initials(actor.name) || "A"}
        </span>
        <div className="min-w-0 collapsed:sr-only">
          <p className="truncate text-[13px] font-semibold text-white">{actor.name}</p>
          <p className="truncate text-xs text-ink-400">{roleLabels[actor.role]}</p>
        </div>
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-1 collapsed:hidden">
        <Link href="/admin/account" className={actionClass}>
          <KeyRound className="size-3.5" aria-hidden="true" /> Account
        </Link>
        <form action={signOutAction}>
          <button type="submit" className={actionClass}>
            <LogOut className="size-3.5" aria-hidden="true" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
