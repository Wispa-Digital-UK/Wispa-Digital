"use client";

import { useEffect } from "react";
import { isPreview } from "@/lib/device";
import { whenIdle } from "@/lib/idle";
import { onFirstInteraction } from "@/lib/interaction";
import { loadMotion } from "@/lib/motion";
import type { Motion, MotionConfig, MotionSetup } from "@/types/motion";

let refreshQueued = false;

/** One ScrollTrigger refresh after a batch of late setups, in case a pin was added above existing triggers. */
function queueRefresh({ ScrollTrigger }: Motion) {
  if (refreshQueued) return;
  refreshQueued = true;
  whenIdle(() => {
    refreshQueued = false;
    ScrollTrigger.refresh();
  });
}

/**
 * Runs a GSAP setup without putting GSAP on the page's first load. Nothing is fetched until the visitor
 * first scrolls, touches, types or moves the pointer; then each setup runs in its own idle moment, or at
 * once when its section nears the viewport. Until then the markup simply shows in its final state.
 * The setup runs in a gsap.context, so its tweens, triggers and returned cleanup are undone on unmount.
 * In the editor's preview it never runs: the copy changes under it as the admin types.
 */
export function useMotion(setup: MotionSetup, { scope }: MotionConfig = {}) {
  useEffect(() => {
    if (isPreview()) return;
    let ctx: gsap.Context | undefined;
    let started = false;
    let stopped = false;
    let cancelIdle = () => {};
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && start(), { rootMargin: "25% 0px" });
    const start = () => {
      if (started) return;
      started = true;
      cancelIdle();
      io.disconnect();
      loadMotion().then((motion) => {
        if (stopped) return;
        ctx = motion.gsap.context(() => setup(motion), scope?.current ?? undefined);
        queueRefresh(motion);
      });
    };
    const stopWaiting = onFirstInteraction(() => {
      cancelIdle = whenIdle(start);
      if (scope?.current) io.observe(scope.current);
    });
    return () => {
      stopped = true;
      stopWaiting();
      cancelIdle();
      io.disconnect();
      ctx?.revert();
    };
    // Set up once per mount, as useGSAP does without dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
