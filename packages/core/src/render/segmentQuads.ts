import type { BoltSegments } from './boltPool.ts';

/**
 * How a list of segments becomes triangles, held once for every renderer that draws one.
 *
 * **Four vertices a segment rather than instancing**, because a segment's two endpoints *are*
 * its geometry: there is no repeated base shape to instance, and an instanced version would
 * upload the same two positions per vertex anyway.
 *
 * **An arc's, and no longer a line's**: a line is one stroke with corners, so its fragments have to
 * know their neighbours and it reads its segments out of a texture (`lineStroke.ts`). An arc needs
 * less: its quads only have to meet. Each vertex at a joint carries where the neighbouring segment
 * goes (`beside`), and the shader puts both segments' corners on the same mitre, so a bend has no
 * notch on its outside and no doubled light on its inside. Until 4.20.2 each quad stood alone and
 * every kink of a bolt showed a wedge cut out of its glow.
 *
 * **A joint is found by the numbers, not declared**: a segment whose start is bit for bit the
 * previous segment's end continues it, which is how `BoltPool` writes an arc, from one node array.
 * What it gives up: two arcs that happen to share an end point are joined there too, which is the
 * picture a single bent arc would make, so nothing is lost but the corner's independence.
 */

/** Four vertices a segment: both ends, both sides, as (along, side). */
export const SEGMENT_CORNERS: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, -1],
  [1, 1],
  [0, 1],
];

/** The static half of a batch: which end and side each vertex is, and the triangle list. */
export interface SegmentQuads {
  readonly corners: Float32Array;
  readonly indices: Uint32Array;
}

export function buildSegmentQuads(capacity: number): SegmentQuads {
  const corners = new Float32Array(capacity * 4 * 2);
  const indices = new Uint32Array(capacity * 6);
  for (let s = 0; s < capacity; s++) {
    const v = s * 4;
    for (let c = 0; c < 4; c++) {
      const corner = SEGMENT_CORNERS[c] as readonly [number, number];
      corners[(v + c) * 2] = corner[0];
      corners[(v + c) * 2 + 1] = corner[1];
    }
    const i = s * 6;
    indices[i] = v;
    indices[i + 1] = v + 1;
    indices[i + 2] = v + 2;
    indices[i + 3] = v;
    indices[i + 4] = v + 2;
    indices[i + 5] = v + 3;
  }
  return { corners, indices };
}

/**
 * Expand this frame's segments to their four vertices each, into arrays the caller owns.
 *
 * `beside` is four floats a vertex: the far point of the segment joined at this vertex's end, and
 * 1 in the fourth when there is one, 0 when the end is free. `arc`'s first float is where the
 * vertex sits along its arc, so the taper runs through a joint rather than stepping at it: the
 * joint takes the middle of the two segments' places, and a free end is as far past its segment's
 * middle as the joint at the other end is. A segment joined at neither end keeps its middle.
 *
 * Returns how many segments were written, which is the pool's count clamped to the batch's
 * capacity — a pool that overruns loses its tail rather than the frame.
 */
export function expandBoltSegments(
  data: BoltSegments,
  capacity: number,
  from: Float32Array,
  to: Float32Array,
  arc: Float32Array,
  beside: Float32Array,
): number {
  const count = Math.min(data.count, capacity);
  for (let s = 0; s < count; s++) {
    const fx = data.from[s * 3] as number;
    const fy = data.from[s * 3 + 1] as number;
    const fz = data.from[s * 3 + 2] as number;
    const tx = data.to[s * 3] as number;
    const ty = data.to[s * 3 + 1] as number;
    const tz = data.to[s * 3 + 2] as number;
    const along = data.along[s] as number;
    const fade = data.fade[s] as number;
    const seed = data.seed[s] as number;
    const gain = data.brightness[s] as number;
    const joinedBefore = s > 0 && continues(data, s - 1, s);
    const joinedAfter = s + 1 < count && continues(data, s, s + 1);
    const alongBefore = joinedBefore ? (data.along[s - 1] as number) : along;
    const alongAfter = joinedAfter ? (data.along[s + 1] as number) : along;
    /* Half a step either side of the middle: from the joints, or mirrored to a free end. */
    const toStart = joinedBefore ? (along - alongBefore) / 2 : (alongAfter - along) / 2;
    const toEnd = joinedAfter ? (alongAfter - along) / 2 : (along - alongBefore) / 2;
    for (let c = 0; c < 4; c++) {
      const v = s * 4 + c;
      const atEnd = (SEGMENT_CORNERS[c] as readonly [number, number])[0] === 1;
      from[v * 3] = fx;
      from[v * 3 + 1] = fy;
      from[v * 3 + 2] = fz;
      to[v * 3] = tx;
      to[v * 3 + 1] = ty;
      to[v * 3 + 2] = tz;
      arc[v * 4] = atEnd ? along + toEnd : along - toStart;
      arc[v * 4 + 1] = fade;
      arc[v * 4 + 2] = seed;
      arc[v * 4 + 3] = gain;
      const joined = atEnd ? joinedAfter : joinedBefore;
      const far = atEnd ? (s + 1) * 3 : (s - 1) * 3;
      const ends = atEnd ? data.to : data.from;
      beside[v * 4] = joined ? (ends[far] as number) : 0;
      beside[v * 4 + 1] = joined ? (ends[far + 1] as number) : 0;
      beside[v * 4 + 2] = joined ? (ends[far + 2] as number) : 0;
      beside[v * 4 + 3] = joined ? 1 : 0;
    }
  }
  return count;
}

/** Whether segment `b` starts exactly where segment `a` ends. */
function continues(data: BoltSegments, a: number, b: number): boolean {
  return (
    data.to[a * 3] === data.from[b * 3] &&
    data.to[a * 3 + 1] === data.from[b * 3 + 1] &&
    data.to[a * 3 + 2] === data.from[b * 3 + 2]
  );
}
