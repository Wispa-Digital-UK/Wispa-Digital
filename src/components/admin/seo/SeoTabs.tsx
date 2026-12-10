"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/seo", label: "Overview" },
  { href: "/admin/seo/listings", label: "Search listings" },
  { href: "/admin/seo/schema", label: "Structured data" },
  { href: "/admin/seo/redirects", label: "Redirects" },
  { href: "/admin/seo/settings", label: "Settings" },
] as const;

/** The SEO Hub's sections. */
export function SeoTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="SEO sections" className="mb-6 inline-flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-ink-100 p-1">
      {TABS.map((tab) => {
        const active = tab.href === "/admin/seo" ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
              active ? "bg-card text-ink-950 shadow-[0_1px_2px_rgb(10_15_29/0.08),0_0_0_1px_rgb(10_15_29/0.04)]" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
