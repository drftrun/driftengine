/**
 * A glyph's curves, and the closed lines of points they come to.
 *
 * Both kinds of font end in the same thing: lines, curves of one control point (TrueType's) and of two
 * (PostScript's). `flatten` cuts each into as few straight runs as stay within a tolerance of it, and says which
 * points are corners of the letter and which only of the cutting, since a wall is smooth across the second.
 */

/** One closed line: where it starts, then runs of `x, y` with none, one or two control points before the end. */
export interface GlyphContour {
  readonly x: number;
  readonly y: number;
  /** Two numbers for a straight run, four for a curve of one control point, six for one of two. */
  readonly runs: readonly (readonly number[])[];
}
/** A glyph's outline: every closed line of it, holes among them, told apart by which way round they go. */
export type GlyphPath = readonly GlyphContour[];

/** A closed line of points, `x, y` and none said twice, with whether each is a corner of the letter itself. */
export interface Loop {
  readonly points: number[];
  readonly corners: boolean[];
}

/** Less of a turn than this, in radians, and two runs are one curve: some type designers leave a hair. */
const SMOOTH = 0.35;

export function flatten(path: GlyphPath, tolerance: number): Loop[] {
  const loops: Loop[] = [];
  for (const contour of path) {
    const points: number[] = [];
    /* Whether a point is where two runs of the font meet, before it is known how sharply. */
    const meets: boolean[] = [];
    const put = (x: number, y: number, meet: boolean): void => {
      const last = points.length - 2;
      if (
        last >= 0 &&
        Math.hypot(x - (points[last] as number), y - (points[last + 1] as number)) < 1e-6
      ) {
        if (meet) meets[last / 2] = true;
        return;
      }
      points.push(x, y);
      meets.push(meet);
    };
    let [x, y] = [contour.x, contour.y];
    put(x, y, true);
    for (const run of contour.runs) {
      const end = run.length - 2;
      const [ex, ey] = [run[end] as number, run[end + 1] as number];
      if (end > 0) {
        /* How far a curve bows from its chord falls with the square of how often it is cut. */
        const bow = bowOf(x, y, run);
        const cuts = Math.min(Math.max(Math.ceil(Math.sqrt(bow / tolerance)), 1), 64);
        for (let i = 1; i < cuts; i++) {
          const [px, py] = along(x, y, run, i / cuts);
          put(px, py, false);
        }
      }
      put(ex, ey, true);
      [x, y] = [ex, ey];
    }
    const last = points.length - 2;
    if (
      last > 0 &&
      Math.hypot(
        (points[0] as number) - (points[last] as number),
        (points[1] as number) - (points[last + 1] as number),
      ) < 1e-6
    ) {
      points.length = last;
      meets.length = last / 2;
    }
    if (points.length < 6) continue;
    loops.push({ points, corners: meets.map((meet, i) => meet && turnAt(points, i) > SMOOTH) });
  }
  return loops;
}

/** How far a curve strays from a straight line, at the most: its second difference, over the eighth it comes to. */
function bowOf(x: number, y: number, run: readonly number[]): number {
  const [ax, ay, bx, by] = run as [number, number, number, number];
  if (run.length === 4) return Math.hypot(x - 2 * ax + bx, y - 2 * ay + by) / 4;
  const [ex, ey] = [run[4] as number, run[5] as number];
  return (
    Math.max(
      Math.hypot(x - 2 * ax + bx, y - 2 * ay + by),
      Math.hypot(ax - 2 * bx + ex, ay - 2 * by + ey),
    ) * 0.75
  );
}

function along(x: number, y: number, run: readonly number[], t: number): [number, number] {
  const u = 1 - t;
  const [ax, ay, bx, by] = run as [number, number, number, number];
  if (run.length === 4) {
    return [u * u * x + 2 * u * t * ax + t * t * bx, u * u * y + 2 * u * t * ay + t * t * by];
  }
  const [ex, ey] = [run[4] as number, run[5] as number];
  const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [a * x + b * ax + c * bx + d * ex, a * y + b * ay + c * by + d * ey];
}

/** How sharply a loop turns at one of its points, in radians. */
export function turnAt(points: readonly number[], i: number): number {
  const n = points.length / 2;
  const at = (k: number): [number, number] => {
    const j = ((k + n) % n) * 2;
    return [points[j] as number, points[j + 1] as number];
  };
  const [[ax, ay], [bx, by], [cx, cy]] = [at(i - 1), at(i), at(i + 1)];
  const [ux, uy, vx, vy] = [bx - ax, by - ay, cx - bx, cy - by];
  return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
}
