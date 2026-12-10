import { cn } from "@/lib/utils";
import type { SiteButtonSize, SiteButtonStyle, SiteButtonVariant } from "@/types/site";

const base =
  "group relative isolate inline-flex items-center gap-3.5 overflow-hidden rounded-full pr-2 font-semibold leading-none tracking-[-0.005em] whitespace-nowrap " +
  "before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:rounded-[inherit] before:bg-fg before:transition-transform before:duration-600 before:ease-out-expo " +
  "hover:text-canvas hover:before:translate-y-0";

const variants: Record<SiteButtonVariant, string> = {
  solid: "bg-accent text-accent-ink",
  ghost: "bg-transparent text-fg shadow-[inset_0_0_0_1px_var(--line-2)]",
};

const sizes: Record<SiteButtonSize, string> = {
  sm: "h-12 pl-5 text-[14.5px]",
  md: "h-15 pl-6.5 text-[15.5px]",
  lg: "h-19 pl-8.5 text-lg max-sm:h-16 max-sm:text-base",
};

/** The public site's pill button styling. */
export function siteButtonClasses({ variant = "solid", size = "md" }: SiteButtonStyle = {}, className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

/** Marks an element for MotionKit's magnetic hover. */
export function magneticProps(magnetic: boolean) {
  return magnetic ? { "data-magnetic": "" } : {};
}
