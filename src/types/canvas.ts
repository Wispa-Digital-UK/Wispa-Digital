import type { createSculpture } from "@/lib/sculpture";
import type { createShopArt } from "@/lib/shopifyArt";

export type CaseKind = "fis" | "sd" | "engine";

/** Pointer position, -0.5…0.5, smoothed. */
export type Pointer = { x: number; y: number };

export type CaseArtDraw = (ctx: CanvasRenderingContext2D, t: number, ptr: Pointer) => void;

export type CaseArtFactory = (w: number, h: number, f: CanvasFonts) => CaseArtDraw;

export type CanvasFonts = { display: string; body: string };

export type SofaModule = { x: number; y: number; w: number; h: number; b: [number, number, number, number]; a: number };

/** A sofa arrangement: eight module slots, null where the arrangement leaves one empty. */
export type SofaConfig = { name: string; code: string; m: Array<SofaModule | null> };

/** One solid of a sofa module, ready to draw: position, size, colours, opacity and camera depth. */
export type SofaBox = { x: number; z: number; w: number; d: number; y: number; hgt: number; top: number[]; side: number[]; a: number; depth: number };

export type SofaShadow = { m: SofaModule; lift: number };

/** A spark drawn into the engine core: angle, radius, inward speed and remaining life. */
export type CoreSpark = { a: number; r: number; v: number; life: number };

export type Vec3 = [number, number, number];

/** Returns a direction for a point (u, v) in -1…1 at time t, and says where spent lines should be reborn. */
export type FlowField = { dir: (u: number, v: number, r: number, t: number) => number; spawn: () => [number, number] };

export type ArtVariant = "services" | "work" | "about" | "careers" | "contact";

export type ArtFrame = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, px: number, py: number) => void;

export type SculptureTheme = "ink" | "paper";

export type SculptureApi = ReturnType<typeof createSculpture>;

export type SculpturePalette = { a: string; b: string; c: string; opacity: number; additive: boolean; size: number };

/** Anything that can be stopped, such as a GSAP tween. */
export type Killable = { kill(): void };

/** Animates `o.value` from 0 to 1 and calls `done` at the end. Supplied by the caller (GSAP). */
export type MorphTween = (o: { value: number }, done: () => void) => Killable;

/** u, v, width, depth on a 10 × 10 plane. */
export type PlaneRect = [number, number, number, number];

export type ShopifyArtParams = { theme: number; app: number; link: number; lift: number };

export type ShopArtApi = ReturnType<typeof createShopArt>;

/** An engine node on the app plane: position, size and label. */
export type ShopNode = { u: number; v: number; s: number; label: string };

/** Points on and inside a unit sphere, the edges between neighbours, and each point's edges. */
export type NeuralNetwork = { pts: Vec3[]; edges: Array<[number, number]>; adj: number[][] };
