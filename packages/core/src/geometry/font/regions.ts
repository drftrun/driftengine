/**
 * Closed lines into filled shapes: which holes are in which outlines, how far each may be drawn in, and the
 * triangles that fill them.
 *
 * A font says what is a hole by which way round it is drawn, against the outlines it is in. Outlines that overlap,
 * as a variable font's strokes do, are each filled on their own: their faces lie on one another and look like one.
 */
import type { Loop } from './outline.ts';

/** An outline, counter-clockwise, and its holes, clockwise: what is filled is on the left of every one of them. */
export interface Region {
  readonly loops: readonly Loop[];
}

/** Twice the area within, above zero for a loop drawn counter-clockwise. */
export function areaOf(points: readonly number[]): number {
  let sum = 0;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    sum +=
      (points[j] as number) * (points[i + 1] as number) -
      (points[i] as number) * (points[j + 1] as number);
  }
  return sum;
}

function contains(points: readonly number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const [ax, ay] = [points[i] as number, points[i + 1] as number];
    const [bx, by] = [points[j] as number, points[j + 1] as number];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function turned({ points, corners }: Loop): Loop {
  const back: number[] = [];
  for (let i = points.length - 2; i >= 0; i -= 2) {
    back.push(points[i] as number, points[i + 1] as number);
  }
  return { points: back, corners: [...corners].reverse() };
}

/** Sort a glyph's loops into shapes. The largest is an outline, and so is every one drawn the way it is. */
export function regionsOf(loops: readonly Loop[]): Region[] {
  const areas = loops.map(({ points }) => areaOf(points));
  const largest = areas.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
  if (largest === 0) return [];
  const outlines: { loop: Loop; area: number; holes: Loop[] }[] = [];
  const holes: Loop[] = [];
  loops.forEach((loop, i) => {
    const area = areas[i] as number;
    if (area === 0) return;
    if (area > 0 === largest > 0) {
      outlines.push({ loop: area > 0 ? loop : turned(loop), area: Math.abs(area), holes: [] });
    } else holes.push(area < 0 ? loop : turned(loop));
  });
  for (const hole of holes) {
    const [x, y] = [hole.points[0] as number, hole.points[1] as number];
    const around = outlines
      .filter(({ loop }) => contains(loop.points, x, y))
      .sort((a, b) => a.area - b.area)[0];
    /* One in nothing is an outline somebody drew the wrong way round, and a font fills it. */
    if (around === undefined) outlines.push({ loop: turned(hole), area: 0, holes: [] });
    else around.holes.push(hole);
  }
  return outlines.map((outline) => ({ loops: [outline.loop, ...outline.holes] }));
}

/** Less than this of a turn back on itself, and a point's two edges are taken to be a needle's. */
const NEEDLE = 0.05;

/**
 * A loop drawn in by each of `steps`, which go up: every one of its points, that far in from both the edges it is on.
 *
 * The edges move in and stay as they are turned; the points go where they meet. An edge that has shrunk to nothing
 * takes its two points into one, which goes on between the edges either side, so a round corner smaller than the
 * step comes to a sharp one and not to a knot. Null where the whole loop has closed on itself.
 */
export function drawnIn(points: readonly number[], steps: readonly number[]): number[][] | null {
  const n = points.length / 2;
  /* What each point of the loop has become: its place in the ring that is left. */
  const now = Array.from({ length: n }, (_, i) => i);
  const x = points.filter((_, i) => i % 2 === 0);
  const y = points.filter((_, i) => i % 2 === 1);
  const edges = normalsOf(points);
  let ring = now.slice();
  /* The edge leaving each point of the ring, by the point it left first. */
  const edge = now.slice();
  let gone = 0;
  const out: number[][] = [];
  const way = (before: number, after: number): [number, number] => {
    const [ax, ay] = [edges[before * 2] as number, edges[before * 2 + 1] as number];
    const [bx, by] = [edges[after * 2] as number, edges[after * 2 + 1] as number];
    const share = Math.max(1 + ax * bx + ay * by, NEEDLE);
    return [-(ax + bx) / share, -(ay + by) / share];
  };
  for (const step of steps) {
    for (;;) {
      const size = ring.length;
      if (size < 3) return null;
      const ways = ring.map((i, k) =>
        way(edge[ring[(k + size - 1) % size] as number] as number, edge[i] as number),
      );
      /* The first edge to shrink to nothing before this step is over. */
      let soonest = step - gone;
      let closing = -1;
      for (let k = 0; k < size; k++) {
        const [i, j] = [ring[k] as number, ring[(k + 1) % size] as number];
        const [dx, dy] = [(x[j] as number) - (x[i] as number), (y[j] as number) - (y[i] as number)];
        const [wi, wj] = [ways[k] as [number, number], ways[(k + 1) % size] as [number, number]];
        /* Along the edge as it was drawn, since one that has shrunk to a hair has lost its own way. */
        const normal = (edge[i] as number) * 2;
        const [tx, ty] = [-(edges[normal + 1] as number), edges[normal] as number];
        const long = dx * tx + dy * ty;
        const closes = (wi[0] - wj[0]) * tx + (wi[1] - wj[1]) * ty;
        if (closes <= 1e-12) continue;
        const when = Math.max(long / closes, 0);
        if (when < soonest) [soonest, closing] = [when, k];
      }
      ring.forEach((i, k) => {
        x[i] = (x[i] as number) + (ways[k] as [number, number])[0] * soonest;
        y[i] = (y[i] as number) + (ways[k] as [number, number])[1] * soonest;
      });
      gone += soonest;
      if (closing < 0) break;
      const [kept, taken] = [ring[closing] as number, ring[(closing + 1) % size] as number];
      edge[kept] = edge[taken] as number;
      for (let i = 0; i < n; i++) if (now[i] === taken) now[i] = kept;
      ring = ring.filter((i) => i !== taken);
    }
    out.push(now.flatMap((i) => [x[i] as number, y[i] as number]));
  }
  return out;
}

/** Which way is out of the shape along each edge, two numbers an edge, the edge that leaves each point. */
export function normalsOf(points: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const j = (i + 2) % points.length;
    const dx = (points[j] as number) - (points[i] as number);
    const dy = (points[j + 1] as number) - (points[i + 1] as number);
    const length = Math.hypot(dx, dy) || 1;
    out.push(dy / length, -dx / length);
  }
  return out;
}

/** A loop without the points that lie where the one before them does. */
export function distinct(points: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const [px, py] = [points[i] as number, points[i + 1] as number];
    if (out.length > 0 && px === out.at(-2) && py === out.at(-1)) continue;
    out.push(px, py);
  }
  while (out.length > 2 && out[0] === out.at(-2) && out[1] === out.at(-1)) out.length -= 2;
  return out;
}

/** Whether any two edges of these loops cross, which an outline drawn in too far does with itself. */
export function crosses(loops: readonly (readonly number[])[]): boolean {
  const edges: number[] = [];
  for (const points of loops) {
    for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
      edges.push(
        points[j] as number,
        points[j + 1] as number,
        points[i] as number,
        points[i + 1] as number,
      );
    }
  }
  const side = (a: number, b: number, c: number): number =>
    ((edges[b] as number) - (edges[a] as number)) *
      ((edges[c + 1] as number) - (edges[a + 1] as number)) -
    ((edges[b + 1] as number) - (edges[a + 1] as number)) *
      ((edges[c] as number) - (edges[a] as number));
  for (let i = 0; i < edges.length; i += 4) {
    for (let j = i + 4; j < edges.length; j += 4) {
      if (side(i, i + 2, j) * side(i, i + 2, j + 2) >= 0) continue;
      if (side(j, j + 2, i) * side(j, j + 2, i + 2) < 0) return true;
    }
  }
  return false;
}

/** A region drawn in: how much of what was asked it took, where its points went at each step, and its face. */
export interface Inset {
  readonly share: number;
  /** By loop, then by step, each as many points as the loop has. */
  readonly loops: readonly (readonly (readonly number[])[])[];
  /** The face left by the last step: its points and its triangles. */
  readonly face: { readonly points: readonly number[]; readonly triangles: readonly number[] };
}

/**
 * Draw a region in by each of `steps`, or by less than they ask where it is too thin to take the last of them: a
 * hairline takes none. What is drawn in too far crosses itself, or slides past its other side without a crossing,
 * and either way no longer fills to its own area, which is how it is told.
 */
export function insetOf(region: Region, steps: readonly number[]): Inset {
  const tried = (share: number): Inset | null => {
    const loops: number[][][] = [];
    for (const { points } of region.loops) {
      const drawn = drawnIn(
        points,
        steps.map((step) => step * share),
      );
      if (drawn === null) return null;
      loops.push(drawn);
    }
    const last = loops.map((drawn) => distinct(drawn.at(-1) as number[]));
    if (last.some((points, i) => areaOf(points) * (i === 0 ? 1 : -1) <= 0)) return null;
    if (crosses(last)) return null;
    const points = last.flat();
    const triangles = fill(last);
    let filled = 0;
    for (let t = 0; t < triangles.length; t += 3) {
      const corner = (k: number): [number, number] => {
        const i = (triangles[t + k] as number) * 2;
        return [points[i] as number, points[i + 1] as number];
      };
      filled += areaOf([...corner(0), ...corner(1), ...corner(2)]);
    }
    const area = last.reduce((sum, loop) => sum + areaOf(loop), 0);
    if (!(area > 0) || Math.abs(filled / area - 1) > 1e-3) return null;
    return { share, loops, face: { points, triangles } };
  };
  const whole = tried(1);
  if (whole !== null) return whole;
  const still = region.loops.map(({ points }) => points);
  let best: Inset = {
    share: 0,
    loops: still.map((points) => steps.map(() => points)),
    face: { points: still.flat(), triangles: fill(still) },
  };
  /* Half the way between what is known to fit and what is known not to, a few times over. */
  for (let i = 0, not = 1; i < 6; i++) {
    const share = (best.share + not) / 2;
    const found = tried(share);
    if (found === null) not = share;
    else best = found;
  }
  return best;
}

/**
 * Fill loops, the first an outline counter-clockwise and the rest holes in it clockwise: three corners a triangle,
 * each a point's place counted through all the loops. Ears are cut off one after another, once every hole has been
 * joined to the outline by a cut there and back, which is quadratic and right for a letter's hundreds of points.
 */
export function fill(loops: readonly (readonly number[])[]): number[] {
  const points = loops.flat();
  const x = (i: number): number => points[i * 2] as number;
  const y = (i: number): number => points[i * 2 + 1] as number;
  const cross = (a: number, b: number, c: number): number =>
    (x(b) - x(a)) * (y(c) - y(a)) - (y(b) - y(a)) * (x(c) - x(a));

  let first = 0;
  const rings = loops.map((loop) => {
    const ring = Array.from({ length: loop.length / 2 }, (_, i) => first + i);
    first += ring.length;
    return ring;
  });
  let ring = rings[0] ?? [];
  const rightmost = (of: readonly number[]): number =>
    of.reduce((best, i) => (x(i) > x(best) ? i : best), of[0] as number);
  const holes = rings.slice(1).sort((a, b) => x(rightmost(b)) - x(rightmost(a)));
  for (const hole of holes) ring = joined(ring, hole, rightmost(hole), x, y, cross);

  const out: number[] = [];
  const same = (a: number, b: number): boolean => a === b || (x(a) === x(b) && y(a) === y(b));
  const size = Math.abs(areaOf(points)) || 1;
  let at = 0;
  let misses = 0;
  while (ring.length > 3) {
    const n = ring.length;
    const [a, b, c] = [ring[(at + n - 1) % n], ring[at % n], ring[(at + 1) % n]] as [
      number,
      number,
      number,
    ];
    const turn = cross(a, b, c);
    /* A point that turns nothing spans no area, and is passed by once nothing better is left. */
    const flat = Math.abs(turn) <= size * 1e-12;
    let ear = turn > 0 && !flat;
    if (ear) {
      for (const o of ring) {
        if (same(o, a) || same(o, b) || same(o, c)) continue;
        if (cross(a, b, o) >= 0 && cross(b, c, o) >= 0 && cross(c, a, o) >= 0) {
          ear = false;
          break;
        }
      }
    }
    if (ear || (flat && misses > 0) || misses > n * 2) {
      if (!flat && (ear || turn > 0)) out.push(a, b, c);
      ring.splice(at % n, 1);
      at = (at + ring.length - 1) % ring.length;
      misses = 0;
    } else {
      at = (at + 1) % n;
      misses++;
    }
  }
  if (ring.length === 3 && cross(ring[0] as number, ring[1] as number, ring[2] as number) > 0) {
    out.push(...ring);
  }
  return out;
}

/** `ring` with `hole` joined to it at `from`, its furthest point to the right, by a cut there and back. */
function joined(
  ring: readonly number[],
  hole: readonly number[],
  from: number,
  x: (i: number) => number,
  y: (i: number) => number,
  cross: (a: number, b: number, c: number) => number,
): number[] {
  const [hx, hy] = [x(from), y(from)];
  /* What is met first going right from the hole: an edge, of which the further end is seen unless a corner juts in. */
  let nearest = Infinity;
  let seen = -1;
  let met = 0;
  for (let k = 0; k < ring.length; k++) {
    const [a, b] = [ring[k] as number, ring[(k + 1) % ring.length] as number];
    if (y(a) > hy === y(b) > hy) continue;
    const at = x(a) + ((hy - y(a)) * (x(b) - x(a))) / (y(b) - y(a));
    if (at < hx - 1e-9 || at >= nearest) continue;
    nearest = at;
    met = at;
    seen = x(a) > x(b) ? k : (k + 1) % ring.length;
  }
  if (seen < 0) return [...ring];
  const end = ring[seen] as number;
  let best = Infinity;
  for (let k = 0; k < ring.length; k++) {
    const i = ring[k] as number;
    if (i === end || x(i) < hx) continue;
    const before = ring[(k + ring.length - 1) % ring.length] as number;
    const after = ring[(k + 1) % ring.length] as number;
    /* Only a corner that juts in can stand between the two, and the least steep of those is seen. */
    if (cross(before, i, after) >= 0) continue;
    if (!within(hx, hy, met, hy, x(end), y(end), x(i), y(i))) continue;
    const steep = Math.abs(y(i) - hy) / Math.max(x(i) - hx, 1e-12);
    if (steep < best) {
      best = steep;
      seen = k;
    }
  }
  /* An earlier cut leaves its points in the ring twice, and the one to join is whose corner has the hole in it. */
  const to = ring[seen] as number;
  const opens = (k: number): boolean => {
    const before = ring[(k + ring.length - 1) % ring.length] as number;
    const after = ring[(k + 1) % ring.length] as number;
    const [past, short] = [cross(to, after, from) >= 0, cross(before, to, from) >= 0];
    return cross(before, to, after) > 0 ? past && short : past || short;
  };
  for (let k = 0; k < ring.length; k++) {
    const i = ring[k] as number;
    if ((i === to || (x(i) === x(to) && y(i) === y(to))) && opens(k)) {
      seen = k;
      break;
    }
  }
  const start = hole.indexOf(from);
  const around = [...hole.slice(start), ...hole.slice(0, start), from];
  return [...ring.slice(0, seen + 1), ...around, ring[seen] as number, ...ring.slice(seen + 1)];
}

/** Whether a point is in a triangle, whichever way round that is. */
function within(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  px: number,
  py: number,
): boolean {
  const ab = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const bc = (cx - bx) * (py - by) - (cy - by) * (px - bx);
  const ca = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
  return (ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0);
}
