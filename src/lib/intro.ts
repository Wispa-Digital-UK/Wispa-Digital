import type { CSSProperties } from "react";

/** Offsets one intro animation (animate-rise, animate-lift) from the start of the page's intro. */
export const introDelay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;
