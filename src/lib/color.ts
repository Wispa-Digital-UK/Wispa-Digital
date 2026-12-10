import { lerp } from "@/lib/math";

/** "#8cefeb" → [140, 239, 235] */
export const hexToRgb = (hex: string) => hex.replace("#", "").match(/.{2}/g)!.map((pair) => parseInt(pair, 16));

export const mixRgb = (from: number[], to: number[], k: number) => from.map((v, i) => lerp(v, to[i], k));

/** An rgba() string, with an optional brightness multiplier. */
export const rgbaCss = (c: number[], alpha = 1, mul = 1) =>
  `rgba(${Math.round(c[0] * mul)},${Math.round(c[1] * mul)},${Math.round(c[2] * mul)},${alpha})`;

/** A colour custom property as an "r,g,b" triple for rgba() strings, e.g. --accent → "92,227,223". */
export function cssVarRgb(name: string, el: Element = document.documentElement, fallback = "92,227,223") {
  const pairs = getComputedStyle(el).getPropertyValue(name).trim().replace("#", "").match(/.{2}/g);
  return pairs ? pairs.map((pair) => parseInt(pair, 16)).join(",") : fallback;
}
