import type { RefObject } from "react";

export interface SplitRevealOptions {
  delay?: number;
  /** ScrollTrigger start, e.g. "top 86%". */
  start?: string;
  /** Play straight away instead of on scroll. */
  immediate?: boolean;
}

export type IdleTask = () => void;

/** GSAP, its plugins and the site's reveal helpers, as `@/lib/gsap` exports them. */
export type Motion = typeof import("@/lib/gsap");

/** Builds animations with the motion kit and may return a cleanup. */
export type MotionSetup = (motion: Motion) => void | (() => void);

export interface MotionConfig {
  /** Root element: the setup runs as soon as it nears the viewport, and selectors are scoped to it. */
  scope?: RefObject<HTMLElement | null>;
}
