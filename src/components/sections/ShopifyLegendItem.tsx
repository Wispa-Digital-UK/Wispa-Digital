import { cn } from "@/lib/utils";
import type { ShopifyLegendItemProps } from "@/types/sections";

/** One key in the Shopify drawing's legend: a layer (diamond) or the beams between them. */
export default function ShopifyLegendItem({ on, beam = false, children }: ShopifyLegendItemProps) {
  return (
    <span className={cn("inline-flex items-center gap-[9px] transition-[opacity,color] duration-600", on ? "text-fg-2 opacity-100" : "opacity-45")}>
      <i
        className={
          beam
            ? "h-[1.5px] w-3.5 bg-accent shadow-[0_0_8px_var(--accent)]"
            : "size-[9px] border border-accent bg-[rgb(92_227_223/0.18)] [transform:rotate(45deg)_scaleY(0.6)]"
        }
      />
      {children}
    </span>
  );
}
