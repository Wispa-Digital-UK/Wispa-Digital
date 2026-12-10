import { Star } from "@/components/icons";
import type { MarqueeSetProps } from "@/types/site";

/** One copy of the marquee's items, each followed by a star. */
export default function MarqueeSet({ copy, items, render }: MarqueeSetProps) {
  return (
    <div className="inline-flex items-center gap-[clamp(28px,3vw,56px)] pr-[clamp(28px,3vw,56px)] whitespace-nowrap" aria-hidden={copy !== "a"}>
      {items.map((s, i) => (
        <span key={copy + i} className="inline-flex items-center gap-[clamp(28px,3vw,56px)]">
          {render ? render(s) : s}
          <Star className="size-3.5 flex-none text-accent" />
        </span>
      ))}
    </div>
  );
}
