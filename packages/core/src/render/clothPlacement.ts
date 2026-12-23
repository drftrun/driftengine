/**
 * Where a cloth-bound vertex goes: what both backends upload of a net at rest, and the reference for what the vertex stage computes.
 *
 * A render vertex is bound to a triangle of the simulation's net. **It is lit and set off by the net round it and not by that triangle alone**:
 * each particle has turned by so much since rest, told by the four of its neighbours that span the widest piece of net round it, and a vertex
 * takes the turn of its three particles by how near it is to each. Two triangles share the particles of their edge, so there is no step where
 * they meet. By the one triangle's own turn, which it was until 4.27.2, light jumped at every edge of the net and a white coat in motion had
 * grey stairs on it.
 *
 * It lies on the round of the net as well: drawn halfway to the plane of each of its particles, which for a fold that is part of a circle is the
 * circle. What it is off that at rest it is off it now, turned, so at rest everything is where it was modelled.
 *
 * What it gives up: a particle's side comes from four neighbours whatever is round it, so a crease one particle wide is rounded; and particles
 * at one place that are not one particle, as along a seam, have an edge between them. What would make it wrong is a net that is told as
 * hard-edged on purpose.
 *
 * **A vertex bound to one particle** (all three indices equal) sits on it and keeps its normal: that is how a binding says "follow this one".
 *
 * `clothPlace` is a reference, as `recon/motionVectors.ts` is: nothing at run time calls it. The vertex stage in `shaders/clothBinding.ts` and
 * the cloth motion stage in `shaders/recon/motion.wgsl.ts` are the same arithmetic for the device, and nothing but a device holds them to this:
 * `demo/dev/skinnedCloth.html` is where the two backends were compared.
 */
import type { ClothBindingData } from './clothBindingData.ts';

/** Where a placement lands, written into caller-owned arrays. */
export interface ClothPlacement {
  readonly position: Float64Array;
  readonly normal: Float64Array;
}

/** Floats a particle has at rest, three texels: its four neighbours, its edge and one over how large its piece is, and its side. */
export const CLOTH_REST_FLOATS = 12;
/** Floats a vertex has: its three particles and how much it follows, where on them, and what it is off the round of the net at rest. */
export const CLOTH_BINDING_FLOATS = 12;
/** More neighbours than this are thinned: a net has six. */
const MOST = 12;
/** A piece that is not square has this much less of a say, by its two lines squared, so a grid goes by its lines and not its diagonals. */
const SQUARE = 0.05;
/** How far a vertex is drawn to the planes of its particles: half, which is exact for a circle. */
export const CLOTH_DRAWN = 0.5;

type Three = readonly [number, number, number];
const less = (at: ArrayLike<number>, a: number, b: number): Three => [
  (at[a * 3] as number) - (at[b * 3] as number),
  (at[a * 3 + 1] as number) - (at[b * 3 + 1] as number),
  (at[a * 3 + 2] as number) - (at[b * 3 + 2] as number),
];
const cross = (a: Three, b: Three): Three => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Three, b: Three): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Three): Three => {
  const long = Math.max(1e-12, Math.sqrt(dot(a, a)));
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Every particle's neighbours and frame at rest, `CLOTH_REST_FLOATS` each, from the triangles a mesh is bound to. Made once a binding. */
export function clothRest({
  triangles,
  rest,
}: Pick<ClothBindingData, 'triangles' | 'rest'>): Float32Array {
  const count = rest.length / 3;
  const neighbours: number[][] = Array.from({ length: count }, () => []);
  const sides: (Three | undefined)[] = Array.from({ length: count });
  const known = new Set<number>();
  for (let t = 0; t < triangles.length; t += 3) {
    const three = [triangles[t], triangles[t + 1], triangles[t + 2]] as [number, number, number];
    const [a, b, c] = three;
    if (a === b || b === c || a === c) continue;
    const name = (a * count + b) * count + c;
    if (known.has(name)) continue;
    known.add(name);
    const side = cross(less(rest, b, a), less(rest, c, a));
    for (const p of three) {
      const round = neighbours[p] as number[];
      for (const q of three) if (q !== p && !round.includes(q)) round.push(q);
      /* Told either way round, a triangle faces as the first one here did. */
      const sum = sides[p] ?? [0, 0, 0];
      const way = dot(sum, side) < 0 ? -1 : 1;
      sides[p] = [sum[0] + side[0] * way, sum[1] + side[1] * way, sum[2] + side[2] * way];
    }
  }
  const out = new Float32Array(count * CLOTH_REST_FLOATS);
  for (let p = 0; p < count; p += 1) {
    const side = sides[p];
    if (side === undefined) continue;
    const four = widest(rest, p, neighbours[p] as number[], unit(side));
    const edge = less(rest, four[2], four[0]);
    const normal = cross(edge, less(rest, four[3], four[1]));
    const size = Math.sqrt(dot(normal, normal));
    out.set(
      [...four, ...unit(edge), size > 1e-12 ? 1 / size : 0, ...unit(normal), 0],
      p * CLOTH_REST_FLOATS,
    );
  }
  return out;
}

type Four = readonly [number, number, number, number];
/** The four round a particle, in order, whose piece of net is the widest seen from its side: three of them, itself one, where there are no more. */
function widest(rest: Float32Array, p: number, round: readonly number[], side: Three): Four {
  const first = unit(cross(side, Math.abs(side[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0]));
  const second = cross(side, first);
  const inOrder = round
    .map((q) => {
      const to = less(rest, q, p);
      return { q, angle: Math.atan2(dot(to, second), dot(to, first)) };
    })
    .sort((a, b) => a.angle - b.angle)
    .filter((_, i, all) => all.length <= MOST || i % Math.ceil(all.length / MOST) === 0)
    .map(({ q }) => q);
  let best: Four = [p, p, p, p];
  let most = -Infinity;
  const tried = (four: Four): void => {
    const e = less(rest, four[2], four[0]);
    const f = less(rest, four[3], four[1]);
    const score = dot(cross(e, f), side) - SQUARE * (dot(e, e) + dot(f, f));
    if (score > most) [best, most] = [four, score];
  };
  const n = inOrder.length;
  const at = (i: number): number => inOrder[i] as number;
  for (let i = 0; i < n; i += 1)
    for (let j = i + 1; j < n; j += 1) {
      tried([at(i), at(j), p, at(i)]);
      tried([at(j), at(i), p, at(j)]);
      for (let k = j + 1; k < n; k += 1) {
        tried([at(i), at(j), at(k), at(i)]);
        for (let l = k + 1; l < n; l += 1) tried([at(i), at(j), at(k), at(l)]);
      }
    }
  return best;
}

/** What the net does at a place on a triangle of it: where its round is there, and what it has turned by, as three columns. */
interface Leaning {
  readonly at: [number, number, number];
  readonly turn: Float64Array;
}

/** `clothLean` and what `clothPlace` does with it, as the vertex stage has them. */
function clothLeaning(
  now: ArrayLike<number>,
  rest: Float32Array,
  [a, b, c]: Three,
  u: number,
  v: number,
): Leaning {
  const by = [1 - u - v, u, v] as const;
  const three = [a, b, c] as const;
  const p = [0, 1, 2].map(
    (k) =>
      (now[a * 3 + k] as number) * by[0] +
      (now[b * 3 + k] as number) * by[1] +
      (now[c * 3 + k] as number) * by[2],
  ) as [number, number, number];
  /* Beside its triangle it takes no less than nothing of a particle. */
  const whole = by.reduce((sum, one) => sum + Math.max(0, one), 0);
  const turn = new Float64Array(9);
  const drawn = [0, 0, 0];
  let said = 0;
  three.forEach((i, k) => {
    const o = i * CLOTH_REST_FLOATS;
    const [q0, q1, q2, q3] = rest.subarray(o, o + 4) as unknown as Four;
    const t0 = [rest[o + 4], rest[o + 5], rest[o + 6]] as unknown as Three;
    const n0 = [rest[o + 8], rest[o + 9], rest[o + 10]] as unknown as Three;
    const e = less(now, q2, q0);
    const across = cross(e, less(now, q3, q1));
    /* Where the net round it has fallen together it has no side to speak of, and those beside it say. */
    const say =
      (Math.max(0, by[k] as number) / whole) *
      Math.min(1, Math.sqrt(dot(across, across)) * (rest[o + 7] as number));
    const [t, n] = [unit(e), unit(across)];
    const [was, is] = [
      [t0, cross(n0, t0), n0],
      [t, cross(n, t), n],
    ] as const;
    for (let column = 0; column < 3; column += 1)
      for (let row = 0; row < 3; row += 1)
        for (let m = 0; m < 3; m += 1)
          turn[column * 3 + row] =
            (turn[column * 3 + row] as number) +
            say * ((is[m] as Three)[row] as number) * ((was[m] as Three)[column] as number);
    const off =
      say * dot([0, 1, 2].map((m) => (now[i * 3 + m] as number) - (p[m] as number)) as never, n);
    for (let m = 0; m < 3; m += 1) drawn[m] = (drawn[m] as number) + off * (n[m] as number);
    said += say;
  });
  const share = 1 / Math.max(said, 1e-6);
  return {
    at: p.map((at, k) => at + CLOTH_DRAWN * share * (drawn[k] as number)) as [
      number,
      number,
      number,
    ],
    turn: turn.map((one) => one * share),
  };
}

const turned = (m: Float64Array, v: ArrayLike<number>): number[] =>
  [0, 1, 2].map(
    (row) =>
      (m[row] as number) * (v[0] as number) +
      (m[3 + row] as number) * (v[1] as number) +
      (m[6 + row] as number) * (v[2] as number),
  );

/** Place a vertex: `now` is the particles, `rest` what `clothRest` gives and `binding` what `packClothBinding` does. */
export function clothPlace(
  now: ArrayLike<number>,
  rest: Float32Array,
  binding: Float32Array,
  vertex: number,
  restNormal: Three,
  out: ClothPlacement,
): void {
  const o = vertex * CLOTH_BINDING_FLOATS;
  const [a, b, c] = binding.subarray(o, o + 3) as unknown as Three;
  if (a === b && b === c) {
    for (let k = 0; k < 3; k += 1) out.position[k] = now[a * 3 + k] as number;
    out.normal.set(restNormal);
    return;
  }
  const { at, turn } = clothLeaning(
    now,
    rest,
    [a, b, c],
    binding[o + 4] as number,
    binding[o + 5] as number,
  );
  const off = turned(turn, binding.subarray(o + 8, o + 11));
  for (let k = 0; k < 3; k += 1) out.position[k] = (at[k] as number) + (off[k] as number);
  out.normal.set(turned(turn, restNormal));
}
