"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Chevron } from "@/components/icons";
import { CmsImage } from "@/components/ui/CmsImage";
import type { CaseCompareSliderProps } from "@/types/site";
import { CaseFrame } from "../CaseFrame";

const SIZES = "(min-width: 1440px) 1440px, 100vw";
const pill = "absolute top-[clamp(12px,1.2vw,20px)] z-2 rounded-full bg-black/60 px-3 py-1.5 text-[11.5px] leading-none font-bold tracking-[0.14em] text-white uppercase backdrop-blur-md";

/**
 * Before and after, one over the other, with a divider to drag. Dragging anywhere on the frame moves it;
 * a real range input underneath gives keyboard and screen-reader control. The after image is clipped in CSS,
 * so moving the divider re-renders nothing but one custom property. The whole slider opens as one frame (CaseMotion).
 */
export function CaseCompareSlider({ before, after, beforeLabel, afterLabel }: CaseCompareSliderProps) {
  const [position, setPosition] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = (clientX: number) => {
    const box = frame.current!.getBoundingClientRect();
    setPosition(Math.min(100, Math.max(0, ((clientX - box.left) / box.width) * 100)));
  };
  const down = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTo(event.clientX);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(event.clientX);
  };
  const up = () => {
    dragging.current = false;
  };

  const ratio = before?.width && before.height ? `${before.width}/${before.height}` : "16/9";

  return (
    <div
      ref={frame}
      className="relative cursor-ew-resize touch-pan-y select-none"
      data-case-media
      style={{ "--pos": `${position}%` } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <CaseFrame image={before} ratio={ratio} sizes={SIZES} placeholder={beforeLabel} reveal={false} />
      <div className="absolute inset-0 overflow-hidden rounded-[clamp(18px,1.8vw,28px)] [clip-path:inset(0_0_0_var(--pos))]">
        {after ? (
          <CmsImage image={after} fill sizes={SIZES} alt={after.alt} />
        ) : (
          <CaseFrame ratio={ratio} sizes={SIZES} placeholder={afterLabel} reveal={false} className="absolute inset-0 rounded-none" />
        )}
      </div>

      <span className={`${pill} left-[clamp(12px,1.2vw,20px)]`}>{beforeLabel}</span>
      <span className={`${pill} right-[clamp(12px,1.2vw,20px)]`}>{afterLabel}</span>

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(position)}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label={`${beforeLabel} and ${afterLabel} comparison`}
        className="peer sr-only"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-(--pos) z-1 w-0.5 -translate-x-1/2 bg-white/90 peer-focus-visible:[&>span]:ring-4 peer-focus-visible:[&>span]:ring-accent"
      >
        <span className="absolute top-1/2 left-1/2 grid size-[clamp(48px,4vw,64px)] -translate-1/2 place-items-center rounded-full bg-white text-[#0b0f14] shadow-[0_10px_30px_-8px_rgb(0_0_0/0.5)] [&_svg]:size-3.5">
          <span className="flex">
            <Chevron className="rotate-90" />
            <Chevron className="-rotate-90" />
          </span>
        </span>
      </div>
    </div>
  );
}
