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
  return (x, y, z) => {
    let best = Infinity;
    let side = 1;
    for (const t of cells.get(
      `${Math.floor(x / reach)},${Math.floor(y / reach)},${Math.floor(z / reach)}`,
    ) ?? []) {
      const [a, b, d] = [0, 1, 2].map((k) => same[indices[t * 3 + k] as number] as number) as [
        number,
        number,
        number,
      ];
      const { far, dx, dy, dz, u, v } = nearestOn(
        [x, y, z],
        [p(a, 0), p(a, 1), p(a, 2)],
        [p(b, 0), p(b, 1), p(b, 2)],
        [p(d, 0), p(d, 1), p(d, 2)],
      );
      if (far >= best - 1e-9) continue;
      best = far;
      const w = 1 - u - v;
      const isAt = [w, u, v].map((share) => share < 1e-6);
      let n: ArrayLike<number> = faces.subarray(t * 3, t * 3 + 3);
      const none = isAt.filter(Boolean).length;
      const own = [a, b, d];
      if (none === 2) n = corners.get(own[isAt.indexOf(false)] as number) ?? n;
      else if (none === 1) {
        const on = own.filter((_, k) => !isAt[k]);
        n = edges.get(edgeOf(on[0] as number, on[1] as number)) ?? n;
      }
      side = dx * (n[0] as number) + dy * (n[1] as number) + dz * (n[2] as number) < 0 ? -1 : 1;
    }
    return best === Infinity ? reach : Math.sqrt(best) * side;
  };
}

type V = readonly [number, number, number];
/** The place on a triangle that is nearest, as how much of its second and third corner it is, and how far off, squared. */
function nearestOn(
  q: V,
  a: V,
  b: V,
  c: V,
): {
  readonly far: number;
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  readonly u: number;
  readonly v: number;
} {
  const ab: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const dot = (x: V, y: V): number => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const from = (p: V): V => [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const at = (u: number, v: number) => {
    const [dx, dy, dz] = [
      q[0] - a[0] - ab[0] * u - ac[0] * v,
      q[1] - a[1] - ab[1] * u - ac[1] * v,
      q[2] - a[2] - ab[2] * u - ac[2] * v,
    ];
    return { far: dx * dx + dy * dy + dz * dz, dx, dy, dz, u, v };
  };
  const [ap, bp, cp] = [from(a), from(b), from(c)];
  const [d1, d2, d3, d4, d5, d6] = [
    dot(ab, ap),
    dot(ac, ap),
    dot(ab, bp),
    dot(ac, bp),
    dot(ab, cp),
    dot(ac, cp),
  ];
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return at(1 - w, w);
  }
  const all = 1 / (va + vb + vc);
  return at(vb * all, vc * all);
}
