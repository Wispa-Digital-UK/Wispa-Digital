"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/device";
import type { AmbientVideoProps } from "@/types/ui";

/**
 * A muted, looping background video. Nothing is downloaded until it scrolls into view, it pauses
 * when it leaves, and with reduced motion it stays on its poster.
 */
export function AmbientVideo({ src, type, poster, title, className }: AmbientVideoProps) {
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
    <video ref={video} className={className} poster={poster} aria-label={title} muted loop playsInline preload="none">
      <source src={src} type={type} />
    </video>
  );
}
