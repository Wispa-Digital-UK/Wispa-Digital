import Link from "next/link";
import { Suspense } from "react";
import { AdminMobileBell } from "@/components/admin/AdminMobileBell";
import { AdminMobileMenu } from "@/components/admin/AdminMobileMenu";
import { AdminSidebarContent } from "@/components/admin/AdminSidebarContent";
import { AdminSidebarSkeleton } from "@/components/admin/AdminSidebarSkeleton";
import { livePulseAction } from "@/app/admin/(shell)/notifications/actions";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { LiveUpdates } from "@/components/ui/LiveUpdates";
import { ToastProvider } from "@/components/admin/toast/ToastProvider";
import { SidebarHeader } from "@/components/admin/shell/SidebarHeader";
import { ThemeToggle } from "@/components/admin/shell/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import type { ChildrenProps } from "@/types/common";

/*
 * Entering the admin from outside (login, the page editor) may block on the session read:
 * better-auth checks its cookie against the clock, so getAdminSession needs connection() and
 * can't sit in "use cache: private". Moves between admin pages are still validated.
 */
export const instant = false;

/**
 * The admin shell: a floating sidebar beside a top bar and the page. It is static; everything
 * that reads the session (nav, top bar, user menu, page content) streams in behind Suspense.
 */
export default function AdminShellLayout({ children }: ChildrenProps) {
  return (
    <ToastProvider>
      <a
        href="#admin-main"
        className="sr-only print:hidden z-50 rounded-lg bg-card px-4 py-2 text-sm font-medium text-ink-950 shadow-lift focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh bg-paper print:block print:bg-white">
        <aside className="sticky top-0 z-30 hidden h-dvh w-[284px] shrink-0 p-3 transition-[width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] collapsed:w-24 lg:block print:hidden">
          <div className="bg-sidebar flex h-full flex-col overflow-hidden rounded-[28px] border border-white/[0.06] shadow-[0_24px_60px_-28px_rgb(4_7_12/0.7)]">
            <SidebarHeader />
            <Suspense fallback={<AdminSidebarSkeleton />}>
              <AdminSidebarContent />
            </Suspense>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-card/85 px-3 backdrop-blur-md lg:hidden print:hidden">
            <Suspense fallback={<span className="size-9" />}>
              <AdminMobileMenu />
            </Suspense>
            <Link href="/admin" className="rounded-lg">
              <Logo />
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <Suspense fallback={<span className="size-9" />}>
                <AdminMobileBell />
              </Suspense>
              <ThemeToggle className="size-9 shadow-none" />
            </div>
          </header>
          <div className="sticky top-0 z-20 hidden bg-paper/80 px-10 pt-5 pb-4 backdrop-blur-md lg:block print:hidden">
            <div className="mx-auto max-w-7xl">
              <Suspense fallback={<div className="h-11" />}>
                <AdminTopBar />
              </Suspense>
            </div>
          </div>
          <main id="admin-main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-8 sm:py-8 lg:px-10 lg:pt-4 lg:pb-10 print:max-w-none print:p-0">
            {children}
            <LiveUpdates pulse={livePulseAction} />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
