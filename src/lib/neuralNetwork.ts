import { TAU } from "@/lib/math";
import type { NeuralNetwork, Vec3 } from "@/types/canvas";

/** Build a neural sphere: points on and inside a sphere, each wired to its nearest neighbours. */
export function buildNetwork(surface: number, inner: number): NeuralNetwork {
  const pts: Vec3[] = [];
  for (let i = 0; i < surface; i++) {
    const y = 1 - (2 * (i + 0.5)) / surface, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const k = 0.94 + Math.random() * 0.1;
    pts.push([Math.cos(th) * r * k, y * k, Math.sin(th) * r * k]);
  }
  for (let i = 0; i < inner; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * TAU, r = 0.25 + Math.random() * 0.5, s = Math.sqrt(1 - u * u);
    pts.push([Math.cos(th) * s * r, u * r, Math.sin(th) * s * r]);
  }
  const key = new Set<string>(), edges: Array<[number, number]> = [], adj: number[][] = pts.map(() => []);
  pts.forEach((p, i) => {
    pts.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2] as const)
      .filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3)
      .forEach(([j]) => {
        const id = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (key.has(id)) return;
        key.add(id); edges.push([i, j]); adj[i].push(edges.length - 1); adj[j].push(edges.length - 1);
      });
  });
  return { pts, edges, adj };
}
