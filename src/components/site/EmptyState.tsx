import { cn } from "@/lib/utils";
import type { EmptyStateProps } from "@/types/site";

/** A boxed "nothing here yet" message: an outlined mark in the corner, the message, then its actions. */
export function EmptyState({ title, text, mark = "0", wide = false, titleId, children }: EmptyStateProps) {
  const Heading = wide ? "h2" : "h3";
  return (
    <div
      className="relative grid justify-items-start gap-4 overflow-hidden rounded-panel bg-surface p-[clamp(32px,4vw,56px)] shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]"
      data-reveal
    >
      <span
        className="pointer-events-none absolute right-[clamp(16px,3vw,48px)] -bottom-[0.18em] font-display text-[clamp(160px,18vw,300px)] leading-none font-extrabold tracking-[-0.06em] text-transparent [-webkit-text-stroke:2px_var(--line-2)]"
        aria-hidden="true"
      >
        {mark}
      </span>
      <Heading
        id={titleId}
        className={cn(
          "relative max-w-[18em] font-display font-bold tracking-[-0.04em]",
          wide ? "text-[clamp(40px,5vw,80px)] leading-[1.02]" : "text-[clamp(28px,2.6vw,42px)] leading-[1.05]",
        )}
      >
        {title}
      </Heading>
      <p className="relative max-w-[34em] text-fg-2">{text}</p>
      {children ? <div className="relative mt-2 flex flex-wrap items-center gap-x-6.5 gap-y-3.5">{children}</div> : null}
    </div>
  );
}
