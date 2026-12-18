"use client";

import { useEffect, type RefObject } from "react";
import { reducedMotion } from "@/lib/device";

/**
 * Plays a muted video while it is on screen and pauses it when it leaves. Does nothing while `enabled` is false
 * (e.g. the visitor paused it) or when the visitor prefers reduced motion.
 */
export function useInViewPlayback(ref: RefObject<HTMLVideoElement | null>, enabled = true) {
  useEffect(() => {
    const video = ref.current;
    if (!video || !enabled || reducedMotion()) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => undefined); // autoplay refused: the poster stays
      else video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, [ref, enabled]);
}
