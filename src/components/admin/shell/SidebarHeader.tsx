import Link from "next/link";
import { SidebarToggle } from "@/components/admin/shell/SidebarToggle";
import { Logo } from "@/components/ui/Logo";

/** The sidebar's pinned top: the brand over a soft teal glow, the Admin badge and the collapse button. On the icon rail they stack. */
export function SidebarHeader() {
  return (
    <div className="relative flex h-[76px] shrink-0 items-center gap-2 border-b border-white/[0.06] pr-3.5 pl-4 collapsed:h-auto collapsed:flex-col collapsed:gap-3 collapsed:px-0 collapsed:py-4">
      <span
        className="pointer-events-none absolute top-1 left-0 size-24 rounded-full bg-teal-400/20 blur-2xl collapsed:left-1/2 collapsed:-translate-x-1/2"
        aria-hidden="true"
      />
      <Link
        href="/admin"
        aria-label="Wispa Digital admin, dashboard"
        className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-300"
      >
        <Logo tone="light" labelClassName="whitespace-nowrap collapsed:hidden" />
      </Link>
      <span className="relative rounded-full bg-teal-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-teal-300 uppercase ring-1 ring-teal-400/25 ring-inset collapsed:hidden">
        Admin
      </span>
      <SidebarToggle className="relative ml-auto collapsed:ml-0" />
    </div>
  );
}
