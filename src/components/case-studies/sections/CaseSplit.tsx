import type { CSSProperties } from "react";
import { LoopVideo } from "@/components/ui/LoopVideo";
import { frameRatio } from "@/lib/case-sections";
import { cn } from "@/lib/utils";
import type { CaseSectionComponentProps } from "@/types/site";
import { CaseAsideHead } from "../CaseAsideHead";
import { CaseCaption } from "../CaseCaption";
import { CaseFrame } from "../CaseFrame";
import { CaseNumberedList } from "../CaseNumberedList";
import { CaseSwatches } from "./CaseSwatches";
import { CaseTypefaces } from "./CaseTypefaces";

/** Column widths: wide media for screens and films, narrow for a portrait sheet beside a fuller panel. */
const columns = { wide: ["1.45fr", "1fr"], narrow: ["0.8fr", "1.3fr"] } as const;

/**
 * Media beside a panel. The media is a looping film, one image or a row of up to three (story screens); the
 * panel holds whichever of a heading, text, numbered list, colour swatches and typefaces are filled in.
 */
export function CaseSplit({ settings }: CaseSectionComponentProps<"split">) {
  const { media, video, ratio, mediaSide, mediaWidth, caption, asideLabel, asideTitle, asideText, points, swatches, typefaces } = settings;
  const [mediaCol, asideCol] = columns[mediaWidth === "narrow" ? "narrow" : "wide"];
  const right = mediaSide === "right";
  const grid = { "--cols": right ? `minmax(0,${asideCol}) minmax(0,${mediaCol})` : `minmax(0,${mediaCol}) minmax(0,${asideCol})` } as CSSProperties;
  const images = media.map((m) => m.image);
  const sizes = images.length > 1 ? `(min-width: 1000px) ${Math.round(55 / images.length)}vw, ${Math.round(100 / images.length)}vw` : "(min-width: 1000px) 58vw, 100vw";

  return (
    <div className="grid items-start gap-[clamp(40px,5vw,96px)] lg:grid-cols-[var(--cols)]" style={grid}>
      <figure className={cn("min-w-0", right && "lg:order-2")} data-reveal>
        {video ? (
          <CaseFrame ratio={frameRatio(ratio, video)} sizes={sizes}>
            <LoopVideo video={video} />
          </CaseFrame>
        ) : images.length > 1 ? (
          <div className="grid gap-[clamp(10px,1.2vw,22px)]" style={{ gridTemplateColumns: `repeat(${images.length}, minmax(0, 1fr))` }}>
            {images.map((image, index) => (
              <CaseFrame key={index} image={image} ratio={frameRatio(ratio, image, "9/16")} sizes={sizes} />
            ))}
          </div>
        ) : (
          <CaseFrame image={images[0]} ratio={frameRatio(ratio, images[0])} sizes={sizes} />
        )}
        {caption ? <CaseCaption>{caption}</CaseCaption> : null}
      </figure>

      <div className={cn("grid min-w-0 gap-[clamp(28px,3vw,48px)]", mediaWidth === "narrow" ? "self-start" : "self-end")}>
        <CaseAsideHead label={asideLabel} title={asideTitle} text={asideText} />
        {points.length ? <CaseNumberedList items={points.map((p) => p.text)} label={asideTitle.replace(/\*/g, "") || asideLabel || undefined} /> : null}
        {swatches.length ? <CaseSwatches swatches={swatches} /> : null}
        {typefaces.length ? <CaseTypefaces typefaces={typefaces} /> : null}
      </div>
    </div>
  );
}
