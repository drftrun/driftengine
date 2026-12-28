/**
 * A polyline as the segments a renderer draws, rewritten in place.
 *
 * **No GL here**, for the reason `sdfTextLayout.ts` gives: which segments a point list
 * produces is the same arithmetic on either backend, so it lives once and the two renderers
 * own only their buffers. It is also the half worth testing, and testing it needs no context.
 *
 * A caller owns one of these for the life of its polyline and rewrites it per frame. That is
 * the whole shape of the thing: an audio waveform, a moving trail and a plotted curve all
 * have a fixed point count and moving points, and none of them should be allocating.
 */

import type { Vec3 } from '../math/color.ts';
import type { Precipitation } from './falling.ts';

/** Line segments for `drawLines` to draw: two points each, `count` of them, in arrays their caller keeps and rewrites. */
export interface LineSegments {
  /** `from` and `to` per segment, three floats each, live segments first. */
  from: Float32Array;
  to: Float32Array;
  /** How many segments of the above are live. */
  count: number;
  readonly capacity: number;
  /**
   * What these stand for, where they are no lines: the streaks of a `RainField`. `drawLines` then draws the rain itself, soft, lit
   * and splashing, and reads none of the above.
   */
  readonly falls?: FallingLines;
}

/** Rain handed over as lines: what to draw for them, given what the caller said of the lines. */
export interface FallingLines {
  take(color: Readonly<Vec3>, widthM: number, opacity: number): Precipitation;
}

/** Room for `capacity` segments, which is one fewer than the points that fill them. */
export function createLineSegments(capacity: number): LineSegments {
  return {
    from: new Float32Array(capacity * 3),
    to: new Float32Array(capacity * 3),
    count: 0,
    capacity,
  };
}

/** What a polyline is beyond its points. */
export interface PolylineOptions {
  /** Join the last point back to the first, so the stroke has no ends. Takes one more segment. */
  readonly closed?: boolean;
}

/**
 * Rewrite a polyline from a flat point list, three floats a point.
 *
 * Returns how many segments were written, which is `pointCount - 1`, or `pointCount` where it is
 * closed, clamped to capacity: a caller that overruns loses its tail rather than its frame, the same
 * rule `expandBoltSegments` follows.
 *
 * **The segments follow one another, and that is what draws them as one stroke** (`lineStroke.ts`):
 * each starts where the last ended. A ring given with its first point again at the end is closed
 * already, so `closed` is for one given without it; two points are not a ring, and stay a line.
 *
 * A list of one point writes nothing rather than a zero-length segment. A degenerate segment
 * is not harmless: its direction is undefined, so the shader falls back to an arbitrary
 * perpendicular and draws a quad of full width pointing nowhere.
 */
export function setPolyline(
  out: LineSegments,
  points: ArrayLike<number>,
  pointCount: number,
  options: PolylineOptions = NO_OPTIONS,
): number {
  const closing = options.closed === true && pointCount > 2 && !returns(points, pointCount);
  const count = Math.max(0, Math.min(closing ? pointCount : pointCount - 1, out.capacity));
  for (let s = 0; s < count; s++) {
    const a = s * 3;
    const b = s + 1 === pointCount ? 0 : a + 3;
    out.from[a] = points[a] as number;
    out.from[a + 1] = points[a + 1] as number;
    out.from[a + 2] = points[a + 2] as number;
    out.to[a] = points[b] as number;
    out.to[a + 1] = points[b + 1] as number;
    out.to[a + 2] = points[b + 2] as number;
  }
  out.count = count;
  return count;
}

const NO_OPTIONS: PolylineOptions = {};

/** Whether the last point is the first one again. */
function returns(points: ArrayLike<number>, pointCount: number): boolean {
  const last = (pointCount - 1) * 3;
  return (
    points[last] === points[0] && points[last + 1] === points[1] && points[last + 2] === points[2]
  );
}
