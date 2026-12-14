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

/** An underlined text link (or button) whose line redraws on hover. */
export const textLinkClasses =
  "relative inline-flex items-center gap-2.5 py-1.5 text-[15.5px] font-semibold [--roll:var(--accent)] [&_svg]:size-[13px] " +
  "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-right after:bg-current after:transition-transform after:duration-600 after:ease-out-expo " +
  "hover:after:origin-left hover:after:scale-x-0 hover:after:animate-line-in";

/** Marks an element for MotionKit's magnetic hover. */
export function magneticProps(magnetic: boolean) {
  return magnetic ? { "data-magnetic": "" } : {};
}
