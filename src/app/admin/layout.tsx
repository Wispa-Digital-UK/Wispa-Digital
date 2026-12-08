import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "../theme.css";
import { AdminMobileMenu, AdminSidebarContent } from "@/components/admin/AdminSidebar";
import { Logo } from "@/components/ui/Logo";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Wispa Admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0b1220" };

function SidebarSkeleton() {
  return (
    <div className="space-y-2 px-6" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="h-7 rounded-md bg-white/5" />
      ))}
    </div>
  );
}

/**
 * Root layout for /admin. The shell is static; everything that reads the
 * session (nav, user menu, page content) streams in behind Suspense.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={fontVariables}>
      <body>
        <a
          href="#admin-main"
          className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium text-ink-950 shadow-lift focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <div className="flex min-h-dvh">
          <aside className="bg-grid sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-ink-950 lg:flex">
            <div className="px-6 pt-5 pb-6">
              <Logo tone="light" />
              <p className="mt-1 pl-9 text-[11px] font-medium tracking-wider text-ink-400 uppercase">Admin</p>
            </div>
            <Suspense fallback={<SidebarSkeleton />}>
              <AdminSidebarContent />
            </Suspense>
          </aside>

          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-ink-200 bg-white/90 px-4 backdrop-blur lg:hidden">
              <Suspense fallback={<span className="size-9" />}>
                <AdminMobileMenu />
              </Suspense>
              <Logo />
            </header>
            <main id="admin-main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 focus:outline-none sm:px-8 sm:py-8">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
