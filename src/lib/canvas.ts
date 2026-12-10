/** Device pixel ratio, capped so full-bleed canvases stay cheap to redraw. */
export const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 1.5);

/** Sizes a 2D canvas's backing store for the screen and scales its context so drawing uses CSS pixels. */
export function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, width: number, height: number) {
  const dpr = pixelRatio();
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
