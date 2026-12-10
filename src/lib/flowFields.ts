import { TAU } from "@/lib/math";
import type { FlowField } from "@/types/canvas";

/* Spawn points: on the rim, or anywhere inside the unit disc. */
const edge = (): [number, number] => {
  const a = Math.random() * TAU, r = 0.92 + Math.random() * 0.12;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const anywhere = (): [number, number] => {
  const a = Math.random() * TAU, r = Math.sqrt(Math.random());
  return [Math.cos(a) * r, Math.sin(a) * r];
};

/** One flow field per service discipline, in the order of `services`. */
export const FLOW_FIELDS: FlowField[] = [
  // Strategy: everything spirals in to one point of focus.
  { dir: (u, v) => Math.atan2(v, u) + Math.PI * 0.5 + 0.62, spawn: edge },
  // Brand: concentric orbits, a mark held in place.
  { dir: (u, v, r) => Math.atan2(v, u) + Math.PI * 0.5 + 0.1 * Math.sin(r * 16), spawn: anywhere },
  // Experience: laminar, guided journeys.
  {
    dir: (u, v, _r, t) => 0.55 * Math.sin(v * 2.3 + t * 0.25) + 0.22 * Math.sin(u * 3.1 - t * 0.2),
    spawn: () => {
      const v = Math.random() * 1.8 - 0.9;
      return [-Math.sqrt(1 - v * v) - 0.02, v];
    },
  },
  // Growth: momentum outward from a centre.
  {
    dir: (u, v, r, t) => Math.atan2(v, u) + 0.4 * Math.sin(r * 5 - t * 0.6),
    spawn: () => {
      const a = Math.random() * TAU, r = Math.random() * 0.12;
      return [Math.cos(a) * r, Math.sin(a) * r];
    },
  },
  // Engineering: orthogonal routes, like a circuit.
  { dir: (u, v) => Math.floor((Math.sin(u * 2.6 + 0.4) + Math.cos(v * 2.2 - 0.3) + Math.sin((u + v) * 1.4)) * 1.4 + 8) * (Math.PI / 2), spawn: anywhere },
];
