import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "../../theme.css";
import { ToastProvider } from "@/components/admin/toast/ToastProvider";
import { PortalNav } from "@/components/portal/PortalNav";
import { PortalNavGate } from "@/components/portal/PortalNavGate";
import { portalPulseAction } from "@/app/portal/(app)/notifications/actions";
import { PortalTopBar } from "@/components/portal/PortalTopBar";
import { LiveUpdates } from "@/components/ui/LiveUpdates";
import { Logo } from "@/components/ui/Logo";
import { CONTACT_EMAIL } from "@/lib/contact";
import { fontVariables } from "@/lib/fonts";
import type { ChildrenProps } from "@/types/common";

export const metadata: Metadata = {
  title: { default: "Client portal", template: "%s · Wispa client portal" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#04070c" };

/* Like the admin shell: the session read can't be prerendered, so entering the portal may block on it. */
export const instant = false;

/**
 * Root layout for the signed-in portal, in the admin's dark theme: a sidebar of tabs beside a top bar and the
 * page. Nothing here links to the admin. The shell is static; what reads the session (the top bar, and the tabs this
 * login may use) streams in behind Suspense, and every page checks the session itself.
 */
export default function PortalShellLayout({ children }: ChildrenProps) {
  return (
    <html lang="en-GB" className={fontVariables} data-theme="dark">
      <body>
        <ToastProvider>
          <a
            href="#portal-main"
            className="sr-only z-50 rounded-lg bg-card px-4 py-2 text-sm font-medium text-ink-950 shadow-lift focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Skip to content
          </a>
          <div className="flex min-h-dvh bg-paper">
            <aside className="sticky top-0 z-30 hidden h-dvh w-[260px] shrink-0 p-3 lg:block">
              <div className="bg-sidebar flex h-full flex-col overflow-hidden rounded-[28px] border border-white/[0.06] shadow-[0_24px_60px_-28px_rgb(4_7_12/0.7)]">
                <div className="relative flex h-[76px] shrink-0 items-center gap-2 border-b border-white/[0.06] px-4">
                  <span className="pointer-events-none absolute top-1 left-0 size-24 rounded-full bg-teal-400/20 blur-2xl" aria-hidden="true" />
                  <Link href="/portal" aria-label="Client portal, overview" className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-300">
                    <Logo tone="light" labelClassName="whitespace-nowrap" />
                  </Link>
                  <span className="relative ml-auto rounded-full bg-teal-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-teal-300 uppercase ring-1 ring-teal-400/25 ring-inset">
                    Client
                  </span>
                </div>
                <Suspense fallback={<PortalNav layout="rail" permissions={[]} />}>
                  <PortalNavGate layout="rail" />
                </Suspense>
                <p className="border-t border-white/[0.06] px-5 py-4 text-xs leading-5 text-slate-400">
                  Questions? Email{" "}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-teal-300 underline-offset-3 hover:underline">
                    {CONTACT_EMAIL}
                  </a>
                </p>
              </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="sticky top-0 z-20 bg-paper/80 px-4 pt-4 pb-3 backdrop-blur-md sm:px-8 lg:px-10 lg:pt-5">
                <div className="mx-auto max-w-6xl space-y-3">
                  <Suspense fallback={<div className="h-11" />}>
                    <PortalTopBar />
                  </Suspense>
                  <div className="lg:hidden">
                    <Suspense fallback={<PortalNav layout="tabs" permissions={[]} />}>
                      <PortalNavGate layout="tabs" />
                    </Suspense>
                  </div>
                </div>
              </div>
              <main id="portal-main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-3 pb-10 focus:outline-none sm:px-8 lg:px-10">
                {children}
                <LiveUpdates pulse={portalPulseAction} />
              </main>
            </div>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
