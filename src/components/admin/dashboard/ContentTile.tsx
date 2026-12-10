import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ContentTileProps } from "@/types/admin";
import { tones } from "./tones";

/** A small count of something live on the site, e.g. published services. */
export function ContentTile({ label, value, href, icon: Icon, tone }: ContentTileProps) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col items-center rounded-2xl bg-card px-3 py-4 text-center shadow-soft ring-1 ring-line transition-[translate,box-shadow] duration-200 ring-inset hover:-translate-y-0.5 hover:shadow-raised"
    >
      <span className={cn("grid size-11 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105", tones[tone].icon)} aria-hidden="true">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <span className="mt-3 text-xs font-medium text-ink-500">{label}</span>
      <span className="mt-1 font-display text-2xl leading-none font-semibold text-ink-950">{value.toLocaleString("en-GB")}</span>
    </Link>
  );
}
