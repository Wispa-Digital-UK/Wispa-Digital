import { safeHex } from "@/lib/case-sections";
import type { CaseSwatchesProps } from "@/types/site";

/** A design system's colours as small cards: the colour, its name and its hex value. */
export function CaseSwatches({ swatches }: CaseSwatchesProps) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(108px,1fr))] gap-2.5" aria-label="Colours">
      {swatches.map((swatch, index) => {
        const colour = safeHex(swatch.hex);
        return (
          <li
            key={`${swatch.name}-${index}`}
            className="rounded-[18px] bg-surface p-2 pb-3.5 shadow-[inset_0_0_0_1px_var(--line)] transition-[translate,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-[inset_0_0_0_1px_var(--line-2),var(--shadow)]"
            data-reveal
          >
            <span
              className="block aspect-[3/2] rounded-[12px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
              style={colour ? { backgroundColor: colour } : undefined}
              aria-hidden="true"
            />
            <span className="mt-3 block px-1.5 text-[15px] leading-tight font-semibold">{swatch.name}</span>
            <span className="mt-1 block px-1.5 font-mono text-[12px] tracking-[0.04em] text-muted uppercase">{swatch.hex}</span>
          </li>
        );
      })}
    </ul>
  );
}
