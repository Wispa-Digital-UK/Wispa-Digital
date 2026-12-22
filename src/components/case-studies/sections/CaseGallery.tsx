import { frameRatio } from "@/lib/case-sections";
import { cn } from "@/lib/utils";
import type { CaseSectionComponentProps } from "@/types/site";
import { CaseCaption } from "../CaseCaption";
import { CaseFrame } from "../CaseFrame";

/** Grid columns and image sizes for each layout. */
const layouts: Record<string, { grid: string; sizes: string }> = {
  single: { grid: "grid-cols-1", sizes: "(min-width: 1440px) 1440px, 100vw" },
  feature: { grid: "grid-cols-2 max-sm:grid-cols-1", sizes: "(min-width: 640px) 50vw, 100vw" },
  pair: { grid: "grid-cols-2 max-sm:grid-cols-1", sizes: "(min-width: 640px) 50vw, 100vw" },
  grid: { grid: "grid-cols-3 max-md:grid-cols-2", sizes: "(min-width: 900px) 33vw, 50vw" },
};

/**
 * Images in one of four layouts. In "feature" the first image spans the full width at its own shape and the
 * rest fall into pairs; elsewhere every frame takes the chosen shape so rows line up.
 */
export function CaseGallery({ settings }: CaseSectionComponentProps<"gallery">) {
  const { layout, ratio, items, caption } = settings;
  const { grid, sizes } = layouts[layout] ?? layouts.single;
  // An empty gallery still shows its layout as placeholders, so a draft page reads as intended.
  const shown = items.length ? items : [{ image: null, caption: "" }];

  return (
    <figure className="min-w-0">
      <ul className={cn("grid gap-x-[clamp(14px,1.6vw,28px)] gap-y-[clamp(28px,3vw,48px)]", grid)}>
        {shown.map((item, index) => {
          const spans = layout === "feature" && index === 0;
          return (
            <li key={index} className={cn("min-w-0", spans && "col-span-full")} data-reveal>
              <CaseFrame
                image={item.image}
                ratio={spans || layout === "single" ? frameRatio(layout === "single" ? ratio : "auto", item.image, "16/9") : frameRatio(ratio, item.image, "4/3")}
                sizes={spans ? layouts.single.sizes : sizes}
              />
              {item.caption ? <p className="mt-4 text-[14.5px] leading-[1.5] text-muted">{item.caption}</p> : null}
            </li>
          );
        })}
      </ul>
      {caption ? <CaseCaption className="mt-[clamp(18px,2vw,28px)]">{caption}</CaseCaption> : null}
    </figure>
  );
}
