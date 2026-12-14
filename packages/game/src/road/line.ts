/**
 * A road as a line: a curve through the points somebody drew, measured out evenly, with how it bends and leans.
 *
 * Everything about a road is read off this one line: the surface that is drawn, the one that is driven on, the ground that
 * is made level under it, where a race is and how far along it everybody has got. **It uses no function a machine rounds its
 * own way**, so a lap is the same lap everywhere.
 */
import { ROAD_POINTS } from './firstRoad.ts';
import { exactCos, exactSin } from '@driftengine/core';
import type { ComponentData, EntityData, Triple } from '../project/types.ts';
import { exactAtan2 } from '../runtime/math.ts';

/** About how far apart two places on the line are, in metres. */
const STEP = 2;
/** Steps the lean is spread over either side, so a car is laid into a bend and not dropped into it. */
const EASE = 6;

/** A road measured out evenly: where it is, which way it goes, how it bends and how it leans, at every place along it. */
export interface RoadLine {
  readonly count: number;
  /** Metres from one place to the next. */
  readonly step: number;
  readonly length: number;
  readonly loop: boolean;
  readonly width: number;
  /** Place, three numbers each; the way it goes over the ground, two each; and one each of the rest. */
  readonly at: Float64Array;
  readonly way: Float64Array;
  /** One over the radius: above 0 is a bend to the left. */
  readonly bend: Float64Array;
  /** How far up its right side is, in metres for each metre across. */
  readonly lean: Float64Array;
}

const distance = (a: Triple, b: Triple): number =>
  Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

/** A curve through four points that goes through the middle two and never loops between them, however far apart they are. */
function through(a: Triple, b: Triple, c: Triple, d: Triple, t: number): Triple {
  const knot = (from: number, p: Triple, q: Triple): number =>
    from + Math.max(1e-4, Math.sqrt(distance(p, q)));
  const t0 = 0;
  const t1 = knot(t0, a, b);
  const t2 = knot(t1, b, c);
  const t3 = knot(t2, c, d);
  const u = t1 + (t2 - t1) * t;
  const mix = (p: Triple, q: Triple, from: number, to: number): Triple => {
    const k = (u - from) / (to - from);
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  };
  const [ab, bc, cd] = [mix(a, b, t0, t1), mix(b, c, t1, t2), mix(c, d, t2, t3)];
  return mix(mix(ab, bc, t0, t2), mix(bc, cd, t1, t3), t1, t2);
}

export function makeLine(points: readonly Triple[], data: Readonly<ComponentData>): RoadLine {
  const width = Math.max(1, Number(data['width'] ?? 9));
  const loop = data['loop'] === true && points.length >= 3;
  const n = points.length;
  const point = (i: number): Triple => {
    if (loop) return points[((i % n) + n) % n] as Triple;
    if (i < 0) return extended(points, 0, 1);
    if (i >= n) return extended(points, n - 1, n - 2);
    return points[i] as Triple;
  };
  /* First finely, then measured out evenly. */
  const fine: Triple[] = [];
  const spans = loop ? n : Math.max(1, n - 1);
  for (let i = 0; i < spans; i += 1) {
    const pieces = Math.max(8, Math.ceil(distance(point(i), point(i + 1)) / 0.5));
    for (let k = 0; k < pieces; k += 1)
      fine.push(through(point(i - 1), point(i), point(i + 1), point(i + 2), k / pieces));
  }
  fine.push(loop ? (fine[0] as Triple) : point(n - 1));
  const run = [0];
  for (let i = 1; i < fine.length; i += 1)
    run.push((run[i - 1] as number) + distance(fine[i - 1] as Triple, fine[i] as Triple));
  const length = Math.max(0.01, run.at(-1) as number);
  const parts = Math.max(loop ? 8 : 1, Math.round(length / STEP));
  const count = loop ? parts : parts + 1;
  const step = length / parts;
  const at = new Float64Array(count * 3);
  let from = 0;
  for (let i = 0; i < count; i += 1) {
    const wanted = i * step;
    while (from < fine.length - 2 && (run[from + 1] as number) < wanted) from += 1;
    const [a, b] = [fine[from] as Triple, fine[from + 1] as Triple];
    const k = Math.min(
      1,
      (wanted - (run[from] as number)) /
        Math.max(1e-9, (run[from + 1] as number) - (run[from] as number)),
    );
    for (let c = 0; c < 3; c += 1)
      at[i * 3 + c] = (a[c] as number) + ((b[c] as number) - (a[c] as number)) * k;
  }
  const next = (i: number, by: number): number =>
    loop ? (((i + by) % count) + count) % count : Math.max(0, Math.min(count - 1, i + by));
  const way = new Float64Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const [a, b] = [next(i, -1), next(i, 1)];
    const dx = (at[b * 3] as number) - (at[a * 3] as number);
    const dz = (at[b * 3 + 2] as number) - (at[a * 3 + 2] as number);
    const far = Math.sqrt(dx * dx + dz * dz) || 1;
    way[i * 2] = dx / far;
    way[i * 2 + 1] = dz / far;
  }
  const bend = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const [a, b] = [next(i, -2), next(i, 2)];
    const [ax, az, bx, bz] = [way[a * 2], way[a * 2 + 1], way[b * 2], way[b * 2 + 1]] as [
      number,
      number,
      number,
      number,
    ];
    const steps = loop ? 4 : Math.max(1, b - a);
    /* The sine of the turn between the two ways. Facing +z, left is +x. */
    bend[i] = (az * bx - ax * bz) / (steps * step);
  }
  const bank = Math.max(0, Number(data['bank'] ?? 0.4));
  const raw = bend.map((one) => Math.max(-0.3, Math.min(0.3, one * 14 * bank)));
  const lean = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    let [sum, total] = [0, 0];
    for (let k = -EASE; k <= EASE; k += 1) {
      const weight = EASE + 1 - Math.abs(k);
      sum += (raw[next(i, k)] as number) * weight;
      total += weight;
    }
    lean[i] = sum / total;
  }
  return { count, step, length, loop, width, at, way, bend, lean };
}

const extended = (points: readonly Triple[], i: number, other: number): Triple => {
  const [a, b] = [points[i] as Triple, (points[other] ?? [0, 0, -1]) as Triple];
  return [a[0] * 2 - b[0], a[1] * 2 - b[1], a[2] * 2 - b[2]];
};

/** The line of a road in a scene's file, placed and turned as its entity is. What it hangs from is not looked at. */
export function lineOf(entity: Readonly<EntityData>): RoadLine | null {
  const data = entity.components?.['road'];
  const points = (data?.['points'] ?? ROAD_POINTS) as readonly Triple[];
  if (data === undefined || !Array.isArray(points) || points.length < 2) return null;
  const [x, y, z] = entity.position ?? [0, 0, 0];
  const turn = ((entity.rotation?.[1] ?? 0) * Math.PI) / 180;
  const [s, c] = [exactSin(turn), exactCos(turn)];
  return makeLine(
    points.map(([px, py, pz]): Triple => [x + px * c + pz * s, y + py, z + pz * c - px * s]),
    data,
  );
}

/** A place on the road: how far along it is, how far to the left of its middle, and how far from it altogether. */
export interface OnRoad {
  index: number;
  /** Metres along it, from its start. */
  along: number;
  left: number;
  /** Metres over its surface. */
  above: number;
  /** Metres over the ground from the middle of where it is on it, whichever way. */
  far: number;
}

/**
 * Where on the road a place is. `hint` is where it was a moment ago: only what is near that is looked at, so somebody on a
 * bridge is not found on the road under it, and a lap is not won by driving over the grass to the line.
 */
export function onRoad(
  line: RoadLine,
  x: number,
  y: number,
  z: number,
  hint: number,
  out: OnRoad,
): OnRoad {
  const { count, at, way, loop, step, lean } = line;
  const reach = hint < 0 ? count : 5;
  let [best, least] = [Math.max(0, hint), Infinity];
  for (let k = hint < 0 ? 0 : -reach; k < reach; k += 1) {
    let i = Math.max(0, hint) + k;
    if (loop) i = ((i % count) + count) % count;
    else if (i < 0 || i >= count) continue;
    const [dx, dy, dz] = [
      x - (at[i * 3] as number),
      y - (at[i * 3 + 1] as number),
      z - (at[i * 3 + 2] as number),
    ];
    const far = dx * dx + dz * dz + dy * dy * 0.5;
    if (far < least) [best, least] = [i, far];
  }
  const [dx, dz] = [x - (at[best * 3] as number), z - (at[best * 3 + 2] as number)];
  const [wx, wz] = [way[best * 2] as number, way[best * 2 + 1] as number];
  out.index = best;
  out.along = best * step + (dx * wx + dz * wz);
  out.left = dx * wz - dz * wx;
  out.far = Math.sqrt(dx * dx + dz * dz);
  out.above = y - ((at[best * 3 + 1] as number) - out.left * (lean[best] as number));
  return out;
}

/** How far over its edge somebody is still on a road. */
export const BESIDE = 9;

/**
 * Follow somebody along a road from where they were. Off it they are still where they left it: how far they have got does
 * not change by what they do on the grass, and they go on from there once they are back.
 */
export function followRoad(line: RoadLine, x: number, y: number, z: number, on: OnRoad): OnRoad {
  const { index, along, left } = on;
  onRoad(line, x, y, z, index, on);
  if (on.far <= line.width / 2 + BESIDE) return on;
  on.index = index;
  on.along = along;
  on.left = left;
  return on;
}

export interface RoadPlace {
  x: number;
  y: number;
  z: number;
  /** Radians about y: the way it goes. */
  heading: number;
}

/** The place so far along a road and so far to the left of its middle. */
export function roadPlace(line: RoadLine, along: number, left: number, out: RoadPlace): RoadPlace {
  const { count, at, way, loop, step, length, lean } = line;
  const s = loop ? ((along % length) + length) % length : Math.max(0, Math.min(length, along));
  const i = Math.min(count - 1, Math.floor(s / step));
  const j = loop ? (i + 1) % count : Math.min(count - 1, i + 1);
  const k = s / step - i;
  const mix = (list: Float64Array, width: number, c: number): number =>
    (list[i * width + c] as number) +
    ((list[j * width + c] as number) - (list[i * width + c] as number)) * k;
  const [wx, wz] = [mix(way, 2, 0), mix(way, 2, 1)];
  out.x = mix(at, 3, 0) + wz * left;
  out.y = mix(at, 3, 1) - left * mix(lean, 1, 0);
  out.z = mix(at, 3, 2) - wx * left;
  out.heading = exactAtan2(wx, wz);
  return out;
}
