import Link from "next/link";
import { Suspense } from "react";
import { AdminMobileMenu } from "@/components/admin/AdminMobileMenu";
import { AdminSidebarContent } from "@/components/admin/AdminSidebarContent";
import { AdminSidebarSkeleton } from "@/components/admin/AdminSidebarSkeleton";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { SidebarToggle } from "@/components/admin/shell/SidebarToggle";
import { ThemeToggle } from "@/components/admin/shell/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import type { ChildrenProps } from "@/types/common";

/**
 * The admin shell: a floating sidebar beside a top bar and the page. It is static; everything
 * that reads the session (nav, top bar, user menu, page content) streams in behind Suspense.
 */
export default function AdminShellLayout({ children }: ChildrenProps) {
  return (
    <>
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-lg bg-card px-4 py-2 text-sm font-medium text-ink-950 shadow-lift focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh bg-paper">
        <aside className="sticky top-0 z-30 hidden h-dvh w-[276px] shrink-0 p-3 transition-[width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] collapsed:w-24 lg:block">
          <div className="bg-sidebar flex h-full flex-col overflow-hidden rounded-[28px] shadow-[0_24px_60px_-28px_rgb(4_7_12/0.7)] ring-1 ring-white/[0.06] ring-inset">
            <div className="flex h-[72px] shrink-0 items-center gap-2 px-6 collapsed:justify-center collapsed:px-0">
              <Link href="/admin" aria-label="Wispa Digital admin, dashboard" className="rounded-lg focus-visible:outline-offset-4 focus-visible:outline-accent-400">
                <Logo tone="light" labelClassName="whitespace-nowrap collapsed:hidden" />
              </Link>
              <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-accent-400 uppercase ring-1 ring-white/10 ring-inset collapsed:hidden">
                Admin
              </span>
            </div>
            <Suspense fallback={<AdminSidebarSkeleton />}>
              <AdminSidebarContent />
            </Suspense>
          </div>
          {/* Set into the sidebar's right edge, level with the open page's item. */}
          <SidebarToggle />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-card/85 px-3 backdrop-blur-md lg:hidden">
            <Suspense fallback={<span className="size-9" />}>
              <AdminMobileMenu />
            </Suspense>
            <Link href="/admin" className="rounded-lg">
              <Logo />
            </Link>
            <ThemeToggle className="ml-auto size-9 shadow-none" />
          </header>
          <div className="sticky top-0 z-20 hidden bg-paper/80 px-10 pt-5 pb-4 backdrop-blur-md lg:block">
            <div className="mx-auto max-w-7xl">
              <Suspense fallback={<div className="h-11" />}>
                <AdminTopBar />
              </Suspense>
            </div>
          </div>
          <main id="admin-main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-8 sm:py-8 lg:px-10 lg:pt-4 lg:pb-10">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
