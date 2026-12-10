import type { Motion } from "@/types/motion";

let loaded: Motion | null = null;
let loading: Promise<Motion> | null = null;

/** GSAP and its plugins, fetched the first time something animates so they stay out of the first load. */
export function loadMotion() {
  loading ??= import("@/lib/gsap").then((motion) => (loaded = motion));
  return loading;
}

/** The motion kit if it has loaded already, for handlers that can do without the animation. */
export const loadedMotion = () => loaded;
