import Link from "next/link";
import { Arrow } from "@/components/icons";
import { servicePath } from "@/lib/content-paths";
import { cn } from "@/lib/utils";
import type { ServiceMenuCardProps } from "@/types/site";

/** One service in the mega menu: number, name and a one-line summary. */
export function ServiceMenuCard({ item, n }: ServiceMenuCardProps) {
  return (
    <Link
      href={servicePath(item.slug)}
      className={cn(
        "group/card relative flex flex-col rounded-2xl border border-line bg-surface/70 px-4.5 pt-4.5 pb-5 transition-[border-color,background-color] duration-400 ease-[ease] hover:border-line-2 hover:bg-surface-2 focus-visible:border-accent",
        item.speciality && "border-accent/20 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_10%,var(--surface)),var(--surface)_70%)]",
      )}
    >
      <span className="text-[11px] leading-none font-semibold tracking-[0.16em] text-accent uppercase">
        {item.speciality ? "Speciality" : String(n).padStart(2, "0")}
      </span>
      <span className="mt-3 font-display text-[22px] leading-none font-bold tracking-[-0.02em] text-fg">{item.title}</span>
      <span className="mt-3 text-[13.5px] leading-snug text-muted">{item.text}</span>
      <span className="absolute top-4 right-4 grid size-7 place-items-center rounded-full border border-line-2 text-fg-2 transition-colors duration-400 ease-[ease] group-hover/card:border-accent group-hover/card:bg-accent group-hover/card:text-accent-ink [&_svg]:size-2.5">
        <Arrow />
      </span>
    </Link>
  );
}
