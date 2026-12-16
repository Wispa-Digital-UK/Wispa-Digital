import { AdminMobileNav } from "@/components/admin/AdminMobileNav";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { adminNavFor } from "@/lib/admin-nav";
import { requireAdmin } from "@/lib/session";
import { getNavCounts } from "@/services/dashboard";

/** Mobile menu button. Reads the session, so render inside <Suspense>. */
export async function AdminMobileMenu() {
  const actor = await requireAdmin();
  const counts = await getNavCounts(actor);
  return <AdminMobileNav groups={adminNavFor(actor)} counts={counts} footer={<AdminUserMenu actor={actor} />} />;
}
