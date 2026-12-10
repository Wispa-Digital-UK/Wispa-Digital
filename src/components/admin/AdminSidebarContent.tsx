import { ArrowUpRight } from "lucide-react";
import { AdminNavLinks } from "@/components/admin/AdminNavLinks";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { adminNavFor } from "@/lib/admin-nav";
import { requireAdmin } from "@/lib/session";

/** Desktop sidebar contents. Reads the session, so render inside <Suspense>. */
export async function AdminSidebarContent() {
  const actor = await requireAdmin();
  return (
    <>
      <div className="flex-1 overflow-y-auto px-3 pt-3 pb-6 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.12)_transparent] collapsed:[scrollbar-width:none]">
        <AdminNavLinks groups={adminNavFor(actor)} />
      </div>
      <div className="space-y-2 p-3">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          title="View website"
          className="group flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium collapsed:justify-center collapsed:px-0 text-ink-300 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-300"
        >
          <ArrowUpRight className="size-4 text-ink-400 transition-colors group-hover:text-sun-400" aria-hidden="true" />
          <span className="collapsed:sr-only">View website</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <AdminUserMenu actor={actor} />
      </div>
    </>
  );
}
