import { KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/admin/actions";
import { roleLabels } from "@/config/permissions";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { AdminUserMenuProps } from "@/types/admin";

const actionClass =
  "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.03] text-xs font-medium text-slate-300 transition-[color,background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-300 collapsed:h-10 [&_svg]:size-3.5";

/** The signed-in admin's card at the foot of the sidebar: who they are, their role, their account and sign out. */
export function AdminUserMenu({ actor }: AdminUserMenuProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1318] p-3 shadow-[0_12px_30px_-18px_rgb(0_0_0/0.8)] collapsed:border-transparent collapsed:bg-transparent collapsed:p-0 collapsed:shadow-none">
      <div className="flex items-center gap-3 collapsed:justify-center">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-teal-300 to-cyan-500 text-[13px] font-semibold text-on-accent ring-2 ring-teal-300/20 ring-offset-2 ring-offset-[#0D1318]"
          aria-hidden="true"
        >
          {initials(actor.name) || "A"}
        </span>
        <div className="min-w-0 collapsed:sr-only">
          <p className="truncate text-[13.5px] font-semibold text-slate-100">{actor.name}</p>
          <p className="truncate text-xs text-slate-500">{roleLabels[actor.role]}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3 collapsed:grid-cols-1 collapsed:border-0">
        <Link href="/admin/account" title="Account" className={cn(actionClass, "hover:border-white/10 hover:bg-white/[0.07] hover:text-white")}>
          <KeyRound aria-hidden="true" />
          <span className="collapsed:sr-only">Account</span>
        </Link>
        <form action={signOutAction}>
          <button
            type="submit"
            title="Sign out"
            className={cn(actionClass, "hover:border-rose-400/30 hover:bg-rose-400/10 hover:text-rose-300")}
          >
            <LogOut aria-hidden="true" />
            <span className="collapsed:sr-only">Sign out</span>
          </button>
        </form>
      </div>
    </div>
  );
}
