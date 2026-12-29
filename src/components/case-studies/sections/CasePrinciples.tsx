import type { CSSProperties } from "react";
import { padNumber } from "@/lib/case-sections";
import { itemNumberClasses } from "@/lib/site-classes";
import type { CaseSectionComponentProps } from "@/types/site";

/** Short numbered principles in columns divided by rules, e.g. the four rules of a design system. */
export function CasePrinciples({ settings }: CaseSectionComponentProps<"principles">) {
  if (!settings.items.length) return null;
  const columns = { "--cols": Math.min(settings.items.length, 4) } as CSSProperties;
  return (
    <ol
      className="grid border-t border-line-2 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] md:max-lg:grid-cols-2 max-md:grid-cols-1"
      style={columns}
    >
      {settings.items.map((item, index) => (
        <li
          key={`${item.title}-${index}`}
          className="border-line-2 pt-[clamp(28px,2.6vw,40px)] pr-[clamp(16px,2vw,32px)] pb-2 max-md:border-b max-md:pb-8 md:max-lg:pb-10 md:max-lg:even:border-l md:max-lg:even:pl-8 lg:not-first:border-l lg:not-first:pl-[clamp(20px,2vw,32px)]"
          data-reveal
        >
          <span className={itemNumberClasses}>{padNumber(index + 1)}</span>
          <h3 data-case-split className="mt-[clamp(14px,1.4vw,22px)] font-display text-[clamp(21px,1.65vw,30px)] leading-[1.15] font-bold tracking-[-0.03em] text-balance">{item.title}</h3>
          <p className="mt-3 max-w-[28em] text-[clamp(15.5px,1.05vw,18px)] leading-[1.6] text-fg-2">{item.text}</p>
        </li>
      ))}
    </ol>
  );
}
