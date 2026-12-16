import { AdminNavLinks } from "@/components/admin/AdminNavLinks";
import { SidebarFooter } from "@/components/admin/shell/SidebarFooter";
import { adminNavFor } from "@/lib/admin-nav";
import { requireAdmin } from "@/lib/session";
import { getNavCounts } from "@/services/dashboard";

/**
 * Desktop sidebar contents: the nav, which scrolls on its own under the pinned header, and the pinned footer.
 * Reads the session, so render inside <Suspense>. The thin scrollbar shows only while the pointer is over the nav.
 */
export async function AdminSidebarContent() {
  const actor = await requireAdmin();
  const counts = await getNavCounts(actor);
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-5 pb-6 [scrollbar-color:transparent_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin] hover:[scrollbar-color:rgb(255_255_255/0.1)_transparent] collapsed:px-2 collapsed:[scrollbar-width:none]">
        <AdminNavLinks groups={adminNavFor(actor)} counts={counts} />
      </div>
      <SidebarFooter actor={actor} />
    </>
  );
}
