"use client";

import { useEffect, useRef } from "react";
import { ISF_POSTER } from "@/lib/case-pages";
import { reducedMotion } from "@/lib/device";

/** Interior Shop Fitters' before/after film, playing on a loop unless the visitor prefers reduced motion. */
export function CaseFilm() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current!;
    if (reducedMotion()) video.pause();
    else video.play().catch(() => undefined); // autoplay refused: the poster stays
  }, []);

  return (
    <video
      ref={ref}
      className="absolute inset-0 size-full object-cover"
      muted
      loop
      playsInline
      preload="metadata"
      poster={ISF_POSTER}
      aria-label="Interior Shop Fitters before and after slider, from the website design"
    >
      <source src="/work/isf/before.webm" type="video/webm" />
      <source src="/work/isf/before.mp4" type="video/mp4" />
    </video>
  );
}
