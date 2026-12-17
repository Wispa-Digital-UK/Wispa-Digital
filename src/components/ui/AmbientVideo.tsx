"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/device";
import type { AmbientVideoProps } from "@/types/ui";

/**
 * A muted, looping background video. It plays while on screen and pauses when it leaves; with reduced
 * motion it stays on its poster (or first frame). By default nothing is downloaded until it scrolls into view.
 */
export function AmbientVideo({ src, type, poster, title, preload = "none", className }: AmbientVideoProps) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = video.current!;
    if (reducedMotion()) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => undefined);
      else el.pause();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <video ref={video} className={className} poster={poster} aria-label={title} muted loop playsInline preload={preload}>
      <source src={src} type={type} />
    </video>
  );
}
