import { AdminMobileNav } from "@/components/admin/AdminMobileNav";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { adminNavFor } from "@/lib/admin-nav";
import { requireAdmin } from "@/lib/session";

/** Mobile menu button. Reads the session, so render inside <Suspense>. */
export async function AdminMobileMenu() {
  const actor = await requireAdmin();
  return <AdminMobileNav groups={adminNavFor(actor)} footer={<AdminUserMenu actor={actor} />} />;
}
