import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type EyebrowProps = Omit<ComponentProps<"p">, "children"> & {
  /** The section number, or an icon, shown in the outlined pill. */
  n: ReactNode;
  children: string;
};

/** Section label: a numbered pill and a short uppercase line that scrambles in on reveal. */
export function Eyebrow({ n, children, className, ...props }: EyebrowProps) {
  return (
    <p className={cn("inline-flex items-center gap-3.5 text-xs leading-none font-semibold tracking-[0.18em] text-muted uppercase", className)} {...props}>
      <b className="inline-grid h-5.5 min-w-7.5 place-items-center rounded-full border border-line-2 px-1.75 font-semibold tracking-[0.06em] text-accent">
        {n}
      </b>
      <span data-scramble>{children}</span>
    </p>
  );
}
