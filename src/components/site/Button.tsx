import Link from "next/link";
import type { ComponentProps } from "react";
import { Arrow } from "@/components/Icons";
import { cn } from "@/lib/utils";
import { Roll } from "./Roll";

type Variant = "solid" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "group relative isolate inline-flex items-center gap-3.5 overflow-hidden rounded-full pr-2 font-semibold leading-none tracking-[-0.005em] whitespace-nowrap " +
  "before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:rounded-[inherit] before:bg-fg before:transition-transform before:duration-600 before:ease-out-expo " +
  "hover:text-canvas hover:before:translate-y-0";

const variants: Record<Variant, string> = {
  solid: "bg-accent text-accent-ink",
  ghost: "bg-transparent text-fg shadow-[inset_0_0_0_1px_var(--line-2)]",
};

const sizes: Record<Size, string> = {
  sm: "h-12 pl-5 text-[14.5px]",
  md: "h-15 pl-6.5 text-[15.5px]",
  lg: "h-19 pl-8.5 text-lg max-sm:h-16 max-sm:text-base",
};

const discVariants: Record<Variant, string> = {
  solid: "bg-accent-ink text-accent",
  ghost: "bg-surface-2 text-fg",
};

const discSizes: Record<Size, string> = {
  sm: "size-8.5",
  md: "size-11",
  lg: "size-14.5",
};

interface ButtonStyle {
  variant?: Variant;
  size?: Size;
}

export function buttonClasses({ variant = "solid", size = "md" }: ButtonStyle = {}, className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

/** The label and the arrow disc that sit inside every button. */
function ButtonInner({ label, variant = "solid", size = "md" }: ButtonStyle & { label: string }) {
  return (
    <>
      <Roll text={label} />
      <span
        data-arrow
        className={cn(
          "grid place-items-center overflow-hidden rounded-full transition-colors duration-400 ease-out-expo group-hover:bg-canvas group-hover:text-fg [&_svg]:size-[15px] group-hover:[&_svg]:animate-nudge",
          discVariants[variant],
          discSizes[size],
        )}
      >
        <Arrow />
      </span>
    </>
  );
}

type ButtonLinkProps = ButtonStyle &
  Omit<ComponentProps<"a">, "href" | "children"> & {
    href: string;
    label: string;
    /** Drift toward the pointer (MotionKit). */
    magnetic?: boolean;
  };

/** A pill link with a rolling label. Internal paths use client-side navigation. */
export function ButtonLink({ href, label, variant, size, magnetic = true, className, ...props }: ButtonLinkProps) {
  const classes = buttonClasses({ variant, size }, className);
  const inner = <ButtonInner label={label} variant={variant} size={size} />;
  const magnet = magnetic ? { "data-magnetic": "" } : {};

  if (href.startsWith("/")) {
    return (
      <Link href={href} className={classes} {...magnet} {...props}>
        {inner}
      </Link>
    );
  }
  return (
    <a href={href} className={classes} {...magnet} {...props}>
      {inner}
    </a>
  );
}

type ButtonProps = ButtonStyle & Omit<ComponentProps<"button">, "children"> & { label: string; magnetic?: boolean };

export function Button({ label, variant, size, magnetic = true, className, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClasses({ variant, size }, className)} {...(magnetic ? { "data-magnetic": "" } : {})} {...props}>
      <ButtonInner label={label} variant={variant} size={size} />
    </button>
  );
}
