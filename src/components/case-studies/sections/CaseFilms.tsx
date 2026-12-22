import { LoopVideo } from "@/components/ui/LoopVideo";
import { frameRatio } from "@/lib/case-sections";
import type { CaseSectionComponentProps } from "@/types/site";
import { CaseCaption } from "../CaseCaption";
import { CaseFrame } from "../CaseFrame";
import { CaseShowreel } from "./CaseShowreel";

/** A click-to-play showreel, then up to four muted loops in pairs, each with an optional caption. */
export function CaseFilms({ settings }: CaseSectionComponentProps<"film">) {
  const { showreel, showreelCaption, loops, loopsCaption } = settings;
  return (
    <div className="grid gap-[clamp(48px,5vw,80px)]">
      <figure className="min-w-0" data-reveal>
        <CaseShowreel video={showreel} />
        {showreelCaption ? <CaseCaption>{showreelCaption}</CaseCaption> : null}
      </figure>
      {loops.length ? (
        <figure className="min-w-0">
          <ul className="grid grid-cols-2 gap-[clamp(14px,1.6vw,28px)] max-sm:grid-cols-1">
            {loops.map((loop, index) => (
              <li key={index} className="min-w-0" data-reveal>
                <CaseFrame ratio={frameRatio("auto", loop.video, "16/9")} sizes="(min-width: 640px) 50vw, 100vw" placeholder="Loop">
                  {loop.video ? <LoopVideo video={loop.video} /> : null}
                </CaseFrame>
              </li>
            ))}
          </ul>
          {loopsCaption ? <CaseCaption>{loopsCaption}</CaseCaption> : null}
        </figure>
      ) : null}
    </div>
  );
}
