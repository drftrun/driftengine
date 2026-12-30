/**
 * Sculpting: a stroke of a brush over a surface, as data, and what it does to it.
 *
 * **A stroke is where the hand was and what it held**, and the same stroke on the same mesh is the same shape: so what is seen while a hand draws is what is kept, a recipe can be gone through again, and whoever cannot hold a pen
 * can write one down.
 *
 * It works on what hangs together within the brush, so the back of an ear is not pulled by a stroke on its front, and where `finer` is said the mesh is split as it goes until its edges are that short. What it gives up is a
 * mesh of tens of millions of triangles, which wants another way of keeping them: this one is for the hundreds of thousands a game has. What would make it wrong is a brush smaller than the triangles under it with no `finer`,
 * which moves one point and makes a spike.
 */
import type { Clay } from './clay.ts';

/** What each brush does to clay, in a sentence for whoever chooses one. */
export const BRUSHES = {
  build: 'Adds where it goes, as clay is laid on',
  carve: 'Takes away where it goes',
  smooth: 'Evens out what is rough',
  grab: 'Takes hold of what is under it and pulls it along',
  inflate: 'Blows it up, each point the way it faces',
  flatten: 'Presses it to one plane',
  crease: 'Cuts a narrow line and draws its sides together',
  pinch: 'Draws together what is under it, for an edge',
} as const;
export type Brush = keyof typeof BRUSHES;
/** The brushes, in the order they are offered. */
export const BRUSH_NAMES = Object.keys(BRUSHES) as Brush[];

export interface Stroke {
  readonly brush: Brush;
  /** Where it went, three numbers a place. A grab takes hold at the first and lets go at the last. */
  readonly at: readonly number[];
  readonly radius: number;
  /** From 0 to 1. */
  readonly strength: number;
  /** How hard the pen was pressed at each place, from 0 to 1. */
  readonly pressed?: readonly number[];
  /** The same on the other side of the plane at this x. */
  readonly mirror?: number;
  /** Split what is under it until no edge is longer than this. */
  readonly finer?: number;
}

/** How far apart it touches down along its way, as a share of its radius. */
const APART = 0.25;
/** No stroke splits more than this many edges in one touch, so that a tiny `finer` is slow and not without end. */
const MOST_SPLIT = 4000;

/** How much of it there is so far from its middle, as a share of its radius squared. */
const falls = (d2: number): number => {
  const k = 1 - d2;
  return k <= 0 ? 0 : k * k * (3 - 2 * k);
};

/** One stroke as it is drawn: `to` for every place the hand comes by. */
export class StrokeHand {
  private readonly last: [number, number, number];
  private left = 0;
  private hardness = 1;
  /** What a grab took hold of: each point, how much of it goes along, and where it was. */
  private readonly held: Map<number, readonly [much: number, x: number, y: number, z: number]>[] =
    [];

  constructor(
    private readonly clay: Clay,
    private readonly how: Omit<Stroke, 'at' | 'pressed'>,
    [x, y, z]: readonly [number, number, number],
    pressed = 1,
  ) {
    this.last = [x, y, z];
    this.hardness = pressed;
    if (how.brush === 'grab')
      for (const isOther of how.mirror === undefined ? [false] : [false, true])
        this.held.push(this.take(isOther));
    else this.touch(x, y, z);
  }

  to([x, y, z]: readonly [number, number, number], pressed = 1): void {
    const { last, how } = this;
    if (how.brush === 'grab')
      return this.pull(x - this.last[0], y - this.last[1], z - this.last[2]);
    const [dx, dy, dz] = [x - last[0], y - last[1], z - last[2]];
    const long = Math.hypot(dx, dy, dz);
    const step = how.radius * APART;
    const from = this.hardness;
    let gone = step - this.left;
    while (gone <= long && long > 0) {
      const t = gone / long;
      this.hardness = from + (pressed - from) * t;
      this.touch(last[0] + dx * t, last[1] + dy * t, last[2] + dz * t);
      gone += step;
    }
    this.left = long - (gone - step);
    this.hardness = pressed;
    last[0] = x;
    last[1] = y;
    last[2] = z;
  }

  // ------------------------------------------------------------------ one touch

  private touch(x: number, y: number, z: number): void {
    this.dab(x, y, z);
    const { mirror } = this.how;
    if (mirror !== undefined && Math.abs(x - mirror) > this.how.radius * 1e-3)
      this.dab(2 * mirror - x, y, z);
  }

  private dab(x: number, y: number, z: number): void {
    const { clay, how } = this;
    const { radius, brush } = how;
    let under = reached(clay, x, y, z, radius);
    if (under.length === 0) return;
    if (how.finer !== undefined && split(clay, under, x, y, z, radius, how.finer))
      under = reached(clay, x, y, z, radius);
    const { at, facing } = clay;
    const r2 = radius * radius;
    /* Which way out is, and the middle of what is there, by how much each has of the brush. */
    let [nx, ny, nz, mx, my, mz, all] = [0, 0, 0, 0, 0, 0, 0];
    for (const p of under) {
      const o = p * 3;
      const w = falls(((at[o]! - x) ** 2 + (at[o + 1]! - y) ** 2 + (at[o + 2]! - z) ** 2) / r2);
      nx += facing[o]! * w;
      ny += facing[o + 1]! * w;
      nz += facing[o + 2]! * w;
      mx += at[o]! * w;
      my += at[o + 1]! * w;
      mz += at[o + 2]! * w;
      all += w;
    }
    const l = Math.hypot(nx, ny, nz);
    if (all <= 0 || l < 1e-9) return;
    [nx, ny, nz, mx, my, mz] = [nx / l, ny / l, nz / l, mx / all, my / all, mz / all];
    const much = how.strength * this.hardness;
    const high = much * radius * 0.09;
    const next: number[] = [];
    for (const p of under) {
      const o = p * 3;
      const [px, py, pz] = [at[o]!, at[o + 1]!, at[o + 2]!];
      const w = falls(((px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2) / r2);
      /* What faces away is the other side of something thin. */
      const faces = facing[o]! * nx + facing[o + 1]! * ny + facing[o + 2]! * nz;
      const k = brush === 'smooth' || faces > -0.2 ? w : 0;
      if (k === 0) {
        next.push(px, py, pz);
        continue;
      }
      if (brush === 'build' || brush === 'carve') {
        const by = (brush === 'build' ? high : -high) * k;
        next.push(px + nx * by, py + ny * by, pz + nz * by);
      } else if (brush === 'inflate') {
        const by = high * k;
        next.push(px + facing[o]! * by, py + facing[o + 1]! * by, pz + facing[o + 2]! * by);
      } else if (brush === 'flatten') {
        const off = (px - mx) * nx + (py - my) * ny + (pz - mz) * nz;
        const by = -off * Math.min(1, k * much * 0.7);
        next.push(px + nx * by, py + ny * by, pz + nz * by);
      } else if (brush === 'smooth') {
        const mean = middleOf(clay, p);
        const by = Math.min(1, k * much);
        next.push(px + (mean[0]! - px) * by, py + (mean[1]! - py) * by, pz + (mean[2]! - pz) * by);
      } else {
        /* Toward its middle along the surface, and for a crease into it as well. */
        const [tx, ty, tz] = [x - px, y - py, z - pz];
        const out = tx * nx + ty * ny + tz * nz;
        const by = k * k * much * (brush === 'pinch' ? 0.3 : 0.18);
        const deep = brush === 'crease' ? -high * k * k * 0.9 : 0;
        next.push(
          px + (tx - nx * out) * by + nx * deep,
          py + (ty - ny * out) * by + ny * deep,
          pz + (tz - nz * out) * by + nz * deep,
        );
      }
    }
    under.forEach((p, i) => clay.move(p, next[i * 3]!, next[i * 3 + 1]!, next[i * 3 + 2]!));
    clay.settle(under);
  }

  private take(isOther: boolean): Map<number, readonly [number, number, number, number]> {
    const { clay, how, last } = this;
    const x = isOther ? 2 * how.mirror! - last[0] : last[0];
    let under = reached(clay, x, last[1], last[2], how.radius);
    if (how.finer !== undefined && split(clay, under, x, last[1], last[2], how.radius, how.finer))
      under = reached(clay, x, last[1], last[2], how.radius);
    const { at } = clay;
    return new Map(
      under.map((p) => {
        const [px, py, pz] = [at[p * 3]!, at[p * 3 + 1]!, at[p * 3 + 2]!];
        const w = falls(
          ((px - x) ** 2 + (py - last[1]) ** 2 + (pz - last[2]) ** 2) / how.radius ** 2,
        );
        return [p, [w * how.strength, px, py, pz]] as const;
      }),
    );
  }
  private pull(dx: number, dy: number, dz: number): void {
    const { clay } = this;
    const [one, other] = this.held;
    /* A point both sides have goes along with both, which on the plane between them is neither way. */
    const all = new Set([...(one?.keys() ?? []), ...(other?.keys() ?? [])]);
    for (const p of all) {
      const [a, b] = [one?.get(p), other?.get(p)];
      const from = (a ?? b)!;
      const [ka, kb] = [a?.[0] ?? 0, b?.[0] ?? 0];
      const both = Math.max(1, ka + kb);
      clay.move(
        p,
        from[1] + (dx * (ka - kb)) / both,
        from[2] + (dy * (ka + kb)) / both,
        from[3] + (dz * (ka + kb)) / both,
      );
    }
    clay.settle(all);
  }
}

/** Go through a stroke from its beginning. */
export function draw(clay: Clay, { at, pressed, ...how }: Stroke): void {
  const place = (i: number): readonly [number, number, number] => [
    at[i * 3]!,
    at[i * 3 + 1]!,
    at[i * 3 + 2]!,
  ];
  const hand = new StrokeHand(clay, how, place(0), pressed?.[0]);
  for (let i = 1; i * 3 < at.length; i += 1) hand.to(place(i), pressed?.[i]);
}

/** The points within a brush that hang together with the one nearest to its middle. */
function reached(clay: Clay, x: number, y: number, z: number, radius: number): number[] {
  const first = clay.nearest(x, y, z);
  if (first < 0) return [];
  const { at } = clay;
  const within = (p: number): boolean =>
    (at[p * 3]! - x) ** 2 + (at[p * 3 + 1]! - y) ** 2 + (at[p * 3 + 2]! - z) ** 2 < radius * radius;
  if (!within(first)) return [];
  const seen = new Set([first]);
  const out = [first];
  for (let i = 0; i < out.length; i += 1)
    for (const t of clay.around[out[i]!]!)
      for (let k = 0; k < 3; k += 1) {
        const p = clay.point(t, k);
        if (seen.has(p)) continue;
        seen.add(p);
        if (within(p)) out.push(p);
      }
  return out;
}

/** Split the longest edges under a brush until none is longer than `most`, a little at a time: the longest first, which keeps triangles from becoming slivers. */
function split(
  clay: Clay,
  under: readonly number[],
  x: number,
  y: number,
  z: number,
  radius: number,
  most: number,
): boolean {
  const { at } = clay;
  const limit = most * 1.4;
  const isUnder = (a: number, b: number): boolean => {
    const [mx, my, mz] = [
      (at[a * 3]! + at[b * 3]!) / 2 - x,
      (at[a * 3 + 1]! + at[b * 3 + 1]!) / 2 - y,
      (at[a * 3 + 2]! + at[b * 3 + 2]!) / 2 - z,
    ];
    return mx * mx + my * my + mz * mz < radius * radius;
  };
  let made = 0;
  /* A brush on one large triangle has no point of it within itself: what is round the nearest one is under it too. */
  let points: Iterable<number> = under;
  for (let round = 0; round < 12 && made < MOST_SPLIT; round += 1) {
    const seen = new Set<string>();
    const long: { readonly a: number; readonly b: number; readonly far: number }[] = [];
    const tris = new Set<number>();
    for (const p of points) for (const t of clay.around[p] ?? []) tris.add(t);
    for (const t of tris)
      for (let k = 0; k < 3; k += 1) {
        const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const far = clay.far(a, b);
        if (far > limit && (isUnder(a, b) || far > radius))
          long.push({ a: Math.min(a, b), b: Math.max(a, b), far });
      }
    if (long.length === 0) break;
    long.sort((p, q) => q.far - p.far || p.a - q.a || p.b - q.b);
    const near = new Set(points);
    for (const { a, b, far } of long) {
      if (made >= MOST_SPLIT) break;
      /* Only what is among the longest of this round: the rest is looked at again once those are halved. */
      if (far < long[0]!.far * 0.6) break;
      if (!clay.around[a]!.some((t) => clay.around[b]!.includes(t))) continue;
      const p = clay.split(a, b);
      near.add(p).add(a).add(b);
      made += 1;
    }
    points = near;
  }
  return made > 0;
}

function middleOf(clay: Clay, p: number): readonly number[] {
  const near = new Set<number>();
  /* On an open edge a point is evened along that edge, or a hole grows with every stroke. */
  const once = new Map<number, number>();
  for (const t of clay.around[p]!)
    for (let k = 0; k < 3; k += 1) {
      const q = clay.point(t, k);
      if (q === p) continue;
      near.add(q);
      once.set(q, (once.get(q) ?? 0) + 1);
    }
  const rim = [...once].flatMap(([q, times]) => (times === 1 ? [q] : []));
  const own = rim.length > 0 ? rim : [...near];
  const sum = [0, 0, 0];
  for (const q of own) for (let c = 0; c < 3; c += 1) sum[c]! += clay.at[q * 3 + c]! / own.length;
  return sum;
}
