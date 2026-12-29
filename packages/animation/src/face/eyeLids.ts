/**
 * The lids of one eye: which points are their edge, which skin goes along with it, and how both are laid on the ball.
 *
 * The edge is told from corner to corner. In between it lies on the ball; at the corners it goes on past it, and there it is left as it is, for that is where
 * the tear duct and the fold are. What the edge does is handed on to the skin round it, less the farther it is, so that a lid keeps its thickness.
 */
import type { MeshData } from '@driftengine/drft';

import { OffTheBall, spotsOf } from './ball.ts';
import type { FaceEye, FaceFrame, Place } from './head.ts';
import { cross, dot, eased, less, placeAt, solve3, unit } from './head.ts';

/** So far off the ball a lid lies, of its radius: a tear's depth. */
export const TEAR = 0.01;
/** So far from the edge the skin goes along with it, and up to here it does so wholly, being the lid's own thickness. */
const [REACH, THICK] = [0.75, 0.14];
/** By so many points of the edge a point of the skin is led. */
const LED = 5;

/** The line between the corners of an eye, and what is up and ahead from it. */
export interface EyeLine {
  readonly inner: Place;
  readonly long: number;
  /** Along it, up and ahead. */
  readonly ways: readonly [Place, Place, Place];
}

export class EyeLids {
  /** The points of the edge, one for each place. */
  readonly rim: Int32Array;
  /** The skin that goes along, how much of it each does, and by which of the edge. */
  readonly near: Int32Array;
  readonly share: Float64Array;
  private readonly led: Int32Array;
  private readonly much: Float64Array;
  readonly off: OffTheBall;
  private readonly corners: readonly [inner: number, outer: number];

  constructor(
    { positions, indices }: MeshData,
    private readonly frame: FaceFrame,
    readonly eye: FaceEye,
    corners: readonly [Place, Place],
  ) {
    const { middle, radius } = eye;
    const spots = spotsOf(positions);
    this.rim = Int32Array.from(
      new Set(
        Array.from(
          eye.rim ?? edgeAt(positions, indices, spots, frame, eye),
          (v) => spots[v] as number,
        ),
      ),
    );
    if (this.rim.length < 6)
      throw new Error(
        'Faces: the skin has no opening at an eye; say which of its points are the edge of the lids (`rim`)',
      );
    const at = Array.from(this.rim, (v) => placeAt(positions, v));
    const nearestTo = (p: Place): number =>
      at.reduce((best, q, i) => (far(q, p) < far(at[best] as Place, p) ? i : best), 0);
    this.corners = [nearestTo(corners[0]), nearestTo(corners[1])];
    const [near, share, led, much]: [number[], number[], number[], number[]] = [[], [], [], []];
    for (let v = 0; v < positions.length / 3; v += 1) {
      const p = placeAt(positions, v);
      if (far(p, middle) > 3.5 * radius) continue;
      const by = at.map((q, i) => [far(p, q), i] as const).sort((a, b) => a[0] - b[0]);
      const first = (by[0] as readonly [number, number])[0];
      const goes = 1 - eased((first / radius - THICK) / REACH);
      if (goes <= 0) continue;
      near.push(v);
      share.push(goes);
      const each = by.slice(0, LED).map(([d]) => Math.exp(-((d / (first + 0.04 * radius)) ** 2)));
      const sum = each.reduce((a, b) => a + b, 0);
      by.slice(0, LED).forEach(([, i], k) => {
        led.push(i);
        much.push((each[k] as number) / sum);
      });
    }
    this.near = Int32Array.from(near);
    this.share = Float64Array.from(share);
    this.led = Int32Array.from(led);
    this.much = Float64Array.from(much);
    this.off = new OffTheBall(positions, indices, spots, middle, radius);
  }

  /** The edge as it is now, and the line from its inner corner to its outer one. */
  line(at: ArrayLike<number>): EyeLine {
    const [inner, outer] = this.corners.map((i) => placeAt(at, this.rim[i] as number)) as [
      Place,
      Place,
    ];
    const across = less(outer, inner);
    const x = unit(across);
    const up = this.frame.ways[1];
    const y = unit(less(up, [x[0] * dot(up, x), x[1] * dot(up, x), x[2] * dot(up, x)]));
    const z = cross(x, y);
    const ahead = dot(z, this.frame.ways[2]) < 0 ? ([-z[0], -z[1], -z[2]] as const) : z;
    return { inner, long: Math.hypot(...across), ways: [x, y, ahead] };
  }

  /** How far along that line each point of the edge is, from nought to one. */
  along(at: ArrayLike<number>, { inner, long, ways }: EyeLine = this.line(at)): Float64Array {
    return Float64Array.from(this.rim, (v) =>
      Math.max(0, Math.min(1, dot(less(placeAt(at, v), inner), ways[0]) / long)),
    );
  }

  /** How far from a middle each point of the edge is. */
  radii(at: ArrayLike<number>, middle: Place): Float64Array {
    return Float64Array.from(this.rim, (v) => far(placeAt(at, v), middle));
  }

  /**
   * Where the ball has to be for the edge to be so far from its middle, as nearly as it can: from where it is, and held so far across the eye, of the way from
   * its inner corner to its outer one.
   */
  seat(at: ArrayLike<number>, from: Place, radii: ArrayLike<number>, across: number): Place {
    const line = this.line(at);
    const along = this.along(at, line);
    const [side] = line.ways;
    const held = dot(line.inner, side) + line.long * across;
    let middle = from;
    for (let round = 0; round < 30; round += 1) {
      const A = new Float64Array(9);
      const b = new Float64Array(3);
      const take = (way: Place, wants: number, counts: number): void => {
        for (let i = 0; i < 3; i += 1) {
          b[i] = (b[i] as number) + counts * (way[i] as number) * wants;
          for (let j = 0; j < 3; j += 1)
            A[i * 3 + j] =
              (A[i * 3 + j] as number) + counts * (way[i] as number) * (way[j] as number);
        }
      };
      this.rim.forEach((v, i) => {
        const d = less(middle, placeAt(at, v));
        const now = Math.hypot(...d);
        take(unit(d), (radii[i] as number) - now, onBall(along[i] as number));
      });
      take(side, held - dot(middle, side), this.rim.length);
      /* A little of staying where it is, for lids that say nothing of how high it is. */
      for (const way of line.ways) take(way, dot(less(from, middle), way), 0.02 * this.rim.length);
      const by = solve3(A, b);
      middle = [middle[0] + by[0], middle[1] + by[1], middle[2] + by[2]];
      if (Math.hypot(...by) < 1e-9 * this.eye.radius) break;
    }
    return middle;
  }

  /** What each point of the skin round it does when those of the edge do this: `each` for each point of the edge, so many numbers a point. */
  handOn(each: ArrayLike<number>, wide: number, take: (v: number, by: Float64Array) => void): void {
    const by = new Float64Array(wide);
    this.near.forEach((v, n) => {
      by.fill(0);
      for (let k = 0; k < LED; k += 1) {
        const [i, much] = [this.led[n * LED + k] as number, this.much[n * LED + k] as number];
        for (let c = 0; c < wide; c += 1)
          by[c] =
            (by[c] as number) + much * (each[i * wide + c] as number) * (this.share[n] as number);
      }
      take(v, by);
    });
  }

  /** Lay the edge so far from the middle, all of it or only as far as it lies on a ball, with the skin round it, in place. */
  lay(at: Float64Array, middle: Place, radii: ArrayLike<number>, all: boolean): void {
    const along = this.along(at);
    const each = new Float64Array(this.rim.length * 3);
    this.rim.forEach((v, i) => {
      const d = less(placeAt(at, v), middle);
      const now = Math.hypot(...d);
      const much = all ? 1 : onBall(along[i] as number);
      const by = (((radii[i] as number) - now) / now) * much;
      for (let c = 0; c < 3; c += 1) each[i * 3 + c] = (d[c] as number) * by;
    });
    this.handOn(each, 3, (v, by) => {
      for (let c = 0; c < 3; c += 1) at[v * 3 + c] = (at[v * 3 + c] as number) + (by[c] as number);
    });
  }
}

/** All of it where a lid lies on its ball, and nothing at the corners. */
export const onBall = (along: number): number => eased(Math.min(along, 1 - along) / 0.24);
const far = (a: Place, b: Place): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Where the skin ends in front of an eye: of all its edges, the one nearest to the ball that goes round before it. */
function edgeAt(
  at: Float32Array,
  indices: Uint32Array,
  spots: Int32Array,
  frame: FaceFrame,
  { middle, radius }: FaceEye,
): number[] {
  const sides = new Map<string, readonly [number, number]>();
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const a = spots[indices[t + k] as number] as number;
      const b = spots[indices[t + ((k + 1) % 3)] as number] as number;
      if (a === b) continue;
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (sides.has(key)) sides.set(key, [-1, -1]);
      else sides.set(key, [a, b]);
    }
  const beside = new Map<number, number[]>();
  for (const [a, b] of sides.values()) {
    if (a < 0) continue;
    beside.set(a, [...(beside.get(a) ?? []), b]);
    beside.set(b, [...(beside.get(b) ?? []), a]);
  }
  let found: number[] = [];
  let least = Infinity;
  const seen = new Set<number>();
  for (const start of beside.keys()) {
    if (seen.has(start)) continue;
    const loop = [start];
    seen.add(start);
    for (let i = 0; i < loop.length; i += 1)
      for (const v of beside.get(loop[i] as number) as number[])
        if (!seen.has(v)) {
          seen.add(v);
          loop.push(v);
        }
    const off = loop.map((v) => less(placeAt(at, v), middle));
    const isAhead = off.every((d) => dot(d, frame.ways[2]) > -0.6 * radius);
    const mean = off.reduce((sum, d) => sum + Math.hypot(...d), 0) / off.length;
    if (loop.length >= 6 && isAhead && mean < 1.8 * radius && mean < least)
      [least, found] = [mean, loop];
  }
  return found;
}
