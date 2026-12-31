/**
 * How far a place is from the outside of a mesh, and on which side of it: what a grip asks of a thing, for things that are no rail and no ball.
 *
 * Its triangles are laid into cells, and only those round about are asked. **Which side is told by the nearest triangle, and where that is an edge or a corner by all that meet there**, or a place before a sharp corner is taken to be inside. So a mesh does not
 * have to be closed: a sheet has a front and a back, and behind it is inside.
 *
 * What it costs is a few milliseconds for some thousand triangles, once a thing. What would make it wrong is a mesh whose triangles are turned the other way round.
 */
import type { MeshData } from '@driftengine/drft';

/** How far a place is from the outside of a thing, in metres: less than nought inside it. */
export type FarFrom = (x: number, y: number, z: number) => number;

/** Make a thing answer how far away its outside is, for hands that are to close round it. */
export function farFrom(
  { positions, indices }: Pick<MeshData, 'positions' | 'indices'>,
  reach = 0.16,
): FarFrom {
  const count = indices.length / 3;
  /* Corners that lie in one place are one, whatever their pictures and lights are cut by. */
  const once = new Map<string, number>();
  const same = Uint32Array.from({ length: positions.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round((positions[v * 3 + c] as number) * 1e5)).join();
    const known = once.get(key);
    if (known !== undefined) return known;
    once.set(key, v);
    return v;
  });
  const p = (v: number, c: number): number => positions[v * 3 + c] as number;
  const faces = new Float64Array(count * 3);
  const corners = new Map<number, [number, number, number]>();
  const edges = new Map<number, [number, number, number]>();
  const edgeOf = (a: number, b: number): number => Math.min(a, b) * 4_194_304 + Math.max(a, b);
  const added = (
    to: Map<number, [number, number, number]>,
    key: number,
    n: readonly number[],
    by: number,
  ): void => {
    const own = to.get(key) ?? [0, 0, 0];
    for (let c = 0; c < 3; c += 1) own[c] = (own[c] as number) + (n[c] as number) * by;
    to.set(key, own);
  };
  const cells = new Map<string, number[]>();
  for (let t = 0; t < count; t += 1) {
    const [a, b, d] = [0, 1, 2].map((k) => same[indices[t * 3 + k] as number] as number) as [
      number,
      number,
      number,
    ];
    const [u, v] = [b, d].map((q) => [0, 1, 2].map((c) => p(q, c) - p(a, c))) as [
      number[],
      number[],
    ];
    const n = [
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    ];
    const long = Math.hypot(...n);
    if (!(long > 1e-14)) continue;
    for (let c = 0; c < 3; c += 1) n[c] = (n[c] as number) / long;
    faces.set(n, t * 3);
    for (const [q, r, s] of [
      [a, b, d],
      [b, d, a],
      [d, a, b],
    ] as const) {
      const [to, on] = [r, s].map((x) => [0, 1, 2].map((c) => p(x, c) - p(q, c))) as [
        number[],
        number[],
      ];
      const cos =
        (to[0]! * on[0]! + to[1]! * on[1]! + to[2]! * on[2]!) /
        (Math.hypot(...to) * Math.hypot(...on) || 1);
      added(corners, q, n, Math.acos(Math.max(-1, Math.min(1, cos))));
      added(edges, edgeOf(q, r), n, 1);
    }
    const [low, high] = [Math.min, Math.max].map((most) =>
      [0, 1, 2].map((c) =>
        Math.floor(
          (most(p(a, c), p(b, c), p(d, c)) + (most === Math.min ? -reach : reach)) / reach,
        ),
      ),
    ) as [number[], number[]];
    for (let x = low[0]!; x <= high[0]!; x += 1)
      for (let y = low[1]!; y <= high[1]!; y += 1)
        for (let z = low[2]!; z <= high[2]!; z += 1) {
          const key = `${x},${y},${z}`;
          const own = cells.get(key);
          if (own === undefined) cells.set(key, [t]);
          else own.push(t);
        }
  }
  /* Its corners by triangle, one after another: what is asked thousands of times makes nothing. */
  const three = new Float64Array(count * 9);
  for (let i = 0; i < count * 3; i += 1)
    for (let c = 0; c < 3; c += 1) three[i * 3 + c] = p(same[indices[i] as number] as number, c);
  return (x, y, z) => {
    let best = Infinity;
    let side = 1;
    const own = cells.get(
      `${Math.floor(x / reach)},${Math.floor(y / reach)},${Math.floor(z / reach)}`,
    );
    if (own === undefined) return reach;
    for (let i = 0; i < own.length; i += 1) {
      const t = own[i] as number;
      /* No nearer than the plane it lies in. */
      const o = t * 9;
      const f = t * 3;
      const off =
        (x - (three[o] as number)) * (faces[f] as number) +
        (y - (three[o + 1] as number)) * (faces[f + 1] as number) +
        (z - (three[o + 2] as number)) * (faces[f + 2] as number);
      if (off * off >= best) continue;
      nearestInto(NEAR, x, y, z, three, o);
      const far = NEAR[0] as number;
      if (far >= best - 1e-9) continue;
      best = far;
      const u = NEAR[4] as number;
      const v = NEAR[5] as number;
      const [isA, isB, isD] = [1 - u - v < 1e-6, u < 1e-6, v < 1e-6];
      const none = (isA ? 1 : 0) + (isB ? 1 : 0) + (isD ? 1 : 0);
      let n: ArrayLike<number> | undefined;
      if (none > 0) {
        const a = same[indices[f] as number] as number;
        const b = same[indices[f + 1] as number] as number;
        const d = same[indices[f + 2] as number] as number;
        if (none === 2) n = corners.get(isA ? (isB ? d : b) : a);
        else if (none === 1) n = edges.get(isA ? edgeOf(b, d) : isB ? edgeOf(a, d) : edgeOf(a, b));
      }
      const nx = n === undefined ? faces[f] : n[0];
      const ny = n === undefined ? faces[f + 1] : n[1];
      const nz = n === undefined ? faces[f + 2] : n[2];
      side =
        (NEAR[1] as number) * (nx as number) +
          (NEAR[2] as number) * (ny as number) +
          (NEAR[3] as number) * (nz as number) <
        0
          ? -1
          : 1;
    }
    return best === Infinity ? reach : Math.sqrt(best) * side;
  };
}

/** What `nearestInto` answers: how far off, squared, the way from there to the place that was asked, and how much of the second and third corner it is. */
export const NEAR = new Float64Array(6);

/** The place on a triangle that is nearest to another, its three corners being nine numbers from `o` on. */
export function nearestInto(
  out: Float64Array,
  x: number,
  y: number,
  z: number,
  p: ArrayLike<number>,
  o: number,
): void {
  const ax = p[o] as number;
  const ay = p[o + 1] as number;
  const az = p[o + 2] as number;
  const bx = (p[o + 3] as number) - ax;
  const by = (p[o + 4] as number) - ay;
  const bz = (p[o + 5] as number) - az;
  const cx = (p[o + 6] as number) - ax;
  const cy = (p[o + 7] as number) - ay;
  const cz = (p[o + 8] as number) - az;
  const px = x - ax;
  const py = y - ay;
  const pz = z - az;
  const d1 = bx * px + by * py + bz * pz;
  const d2 = cx * px + cy * py + cz * pz;
  const bb = bx * bx + by * by + bz * bz;
  const bc = bx * cx + by * cy + bz * cz;
  const cc = cx * cx + cy * cy + cz * cz;
  /* From the second corner and from the third the same two, less what lies between. */
  const d3 = d1 - bb;
  const d4 = d2 - bc;
  const d5 = d1 - bc;
  const d6 = d2 - cc;
  const vc = d1 * d4 - d3 * d2;
  const vb = d5 * d2 - d1 * d6;
  const va = d3 * d6 - d5 * d4;
  let u = 0;
  let v = 0;
  if (d1 <= 0 && d2 <= 0) u = 0;
  else if (d3 >= 0 && d4 <= d3) u = 1;
  else if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3);
  else if (d6 >= 0 && d5 <= d6) v = 1;
  else if (vb <= 0 && d2 >= 0 && d6 <= 0) v = d2 / (d2 - d6);
  else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    v = (d4 - d3) / (d4 - d3 + (d5 - d6));
    u = 1 - v;
  } else {
    const all = 1 / (va + vb + vc);
    u = vb * all;
    v = vc * all;
  }
  const dx = px - bx * u - cx * v;
  const dy = py - by * u - cy * v;
  const dz = pz - bz * u - cz * v;
  out[0] = dx * dx + dy * dy + dz * dz;
  out[1] = dx;
  out[2] = dy;
  out[3] = dz;
  out[4] = u;
  out[5] = v;
}
