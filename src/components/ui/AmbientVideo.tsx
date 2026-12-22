"use client";

import { useRef } from "react";
import { useInViewPlayback } from "@/hooks/useInViewPlayback";
import type { AmbientVideoProps } from "@/types/ui";

/**
 * A muted, looping background video. It plays while on screen and pauses when it leaves; with reduced
 * motion it stays on its poster (or first frame). By default nothing is downloaded until it scrolls into view.
 */
export function AmbientVideo({ src, type, poster, title, preload = "none", className }: AmbientVideoProps) {
  const video = useRef<HTMLVideoElement>(null);
  useInViewPlayback(video);

  return (
    <video ref={video} className={className} poster={poster} aria-label={title} muted loop playsInline preload={preload}>
      <source src={src} type={type} />
    </video>
  );
}
