import type { CSSProperties } from "react";
import { CmsImage } from "@/components/ui/CmsImage";
import { cn } from "@/lib/utils";
import type { CaseFrameProps } from "@/types/site";

/** A drawing sheet: warm paper ruled into 24 px cells, every fifth line heavier. Empty frames wait on it. */
const sheet: CSSProperties = {
  backgroundColor: "#eeeae2",
  backgroundImage:
    "linear-gradient(90deg, #d9d4cb 1px, transparent 1px), linear-gradient(#d9d4cb 1px, transparent 1px), " +
    "linear-gradient(90deg, #e5e1d9 1px, transparent 1px), linear-gradient(#e5e1d9 1px, transparent 1px)",
  backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
};

/**
 * A rounded media frame of a set shape. It shows what it is given (a film), else the image (lazy unless
 * `preload`), else a placeholder sheet of the same shape naming what goes there, so the layout holds before media arrives.
 * Inside a chapter it opens as it scrolls in (CaseMotion) unless `reveal` is off.
 */
export function CaseFrame({ image, ratio, sizes, preload, placeholder = "Image", reveal = true, className, children }: CaseFrameProps) {
  let body = children;
  if (!body && image) {
    body = (
      <CmsImage
        image={image}
        fill
        sizes={sizes}
        preload={preload}
        className="transition-transform duration-[1400ms] ease-out-expo group-hover/frame:scale-[1.025]"
      />
    );
  }

  return (
    <div
      className={cn("group/frame relative isolate overflow-hidden rounded-[clamp(18px,1.8vw,28px)] bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)]", className)}
      style={{ aspectRatio: ratio }}
      data-case-media={reveal || undefined}
    >
      {body ?? (
        <div className="absolute inset-0 grid place-items-center" style={sheet}>
          <span className="rounded-full bg-[#0d0d0d]/80 px-3.5 py-2 font-mono text-[11px] tracking-[0.14em] text-[#eeeae2] uppercase">
            {placeholder} · {ratio.replace("/", ":")}
          </span>
        </div>
      )}
    </div>
  );
}
