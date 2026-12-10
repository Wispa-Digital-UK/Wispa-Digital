import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { QuickActionLinkProps } from "@/types/admin";

/** One of the dashboard's quick actions, as a card with a round icon and an arrow button. */
export function QuickActionLink({ label, description, href, icon: Icon, featured = false }: QuickActionLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-4 rounded-2xl p-3.5 pr-3.5 transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5",
        featured ? "bg-hero text-white shadow-[0_20px_40px_-22px_rgb(4_7_12/0.9)]" : "bg-card shadow-soft ring-1 ring-line ring-inset hover:shadow-raised",
      )}
    >
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full",
          featured ? "bg-white/12 text-white ring-1 ring-white/20 ring-inset" : "bg-accent-50 text-accent-600",
        )}
        aria-hidden="true"
      >
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm font-semibold", featured ? "text-white" : "text-ink-950")}>{label}</span>
        <span className={cn("mt-0.5 block truncate text-xs", featured ? "text-white/70" : "text-ink-500")}>{description}</span>
      </span>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:translate-x-0.5",
          featured ? "bg-card text-ink-950" : "text-ink-700 ring-1 ring-ink-200 ring-inset group-hover:bg-ink-950 group-hover:text-card group-hover:ring-ink-950",
        )}
        aria-hidden="true"
      >
        <ChevronRight className="size-4" />
      </span>
    </Link>
  );
}
