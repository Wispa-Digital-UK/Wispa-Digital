import { KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/admin/actions";
import type { AdminActor } from "@/types/auth";

/** Signed-in admin's name, role, account link and sign out (sidebar footer). */
export function AdminUserMenu({ actor }: { actor: AdminActor }) {
  const initials = actor.name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-500/20 text-xs font-semibold text-accent-200" aria-hidden="true">
          {initials || "A"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-white">{actor.name}</p>
          <p className="truncate text-xs text-ink-400 capitalize">{actor.role}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-1 px-1.5">
        <Link
          href="/admin/account"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-ink-300 hover:bg-white/5 hover:text-white"
        >
          <KeyRound className="size-3.5" aria-hidden="true" /> Account
        </Link>
        <form action={signOutAction} className="flex-1">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-ink-300 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-3.5" aria-hidden="true" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
