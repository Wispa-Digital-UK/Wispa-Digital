import { ExternalLink } from "lucide-react";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import type { SidebarFooterProps } from "@/types/admin";

/** The sidebar's pinned foot, set apart from the nav: a link to the live site and the signed-in admin's card. */
export function SidebarFooter({ actor }: SidebarFooterProps) {
  return (
    <div className="shrink-0 space-y-3 border-t border-white/[0.06] p-3 collapsed:px-2">
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        title="View website"
        className="group flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-slate-400 transition-[color,background-color] duration-200 hover:bg-white/[0.04] hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal-300 collapsed:justify-center collapsed:px-0"
      >
        <ExternalLink className="size-[18px] shrink-0 text-slate-500 transition-colors duration-200 group-hover:text-teal-300" strokeWidth={1.75} aria-hidden="true" />
        <span className="collapsed:sr-only">View website</span>
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <AdminUserMenu actor={actor} />
    </div>
  );
}
