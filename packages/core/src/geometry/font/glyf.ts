/**
 * TrueType outlines: the `glyf` table, whose curves have one control point each.
 *
 * A glyph is either points, some on the line and some controlling it, two of the second in a row having a point
 * of the first halfway between them; or others put together, each moved and turned, as an accented letter is.
 */
import type { GlyphContour, GlyphPath } from './outline.ts';

interface Point {
  readonly x: number;
  readonly y: number;
  readonly on: boolean;
}

/* A letter made of letters made of letters is as deep as any real one goes. */
const DEEPEST = 8;

export function readGlyf(
  glyf: DataView,
  loca: DataView,
  wide: boolean,
  glyphCount: number,
): (glyph: number) => GlyphPath {
  const startOf = (glyph: number): number => {
    const at = glyph * (wide ? 4 : 2);
    if (at + (wide ? 4 : 2) > loca.byteLength) return glyf.byteLength;
    return wide ? loca.getUint32(at) : loca.getUint16(at) * 2;
  };
  const contoursOf = (glyph: number, depth: number): Point[][] => {
    if (glyph < 0 || glyph >= glyphCount || depth > DEEPEST) return [];
    const [start, end] = [startOf(glyph), startOf(glyph + 1)];
    if (end <= start || start + 10 > glyf.byteLength) return [];
    const count = glyf.getInt16(start);
    return count >= 0
      ? pointsOf(glyf, start + 10, count)
      : partsOf(glyf, start + 10, (part) => contoursOf(part, depth + 1));
  };
  return (glyph) =>
    contoursOf(glyph, 0)
      .map(contourOf)
      .filter((contour) => contour !== null);
}

function pointsOf(glyf: DataView, from: number, count: number): Point[][] {
  if (count === 0) return [];
  let at = from;
  const ends: number[] = [];
  for (let i = 0; i < count; i++, at += 2) ends.push(glyf.getUint16(at));
  const total = (ends[count - 1] as number) + 1;
  at += 2 + glyf.getUint16(at);
  const flags = new Uint8Array(total);
  for (let i = 0; i < total;) {
    const flag = glyf.getUint8(at++);
    const times = (flag & 8) === 0 ? 1 : glyf.getUint8(at++) + 1;
    for (let k = 0; k < times && i < total; k++) flags[i++] = flag;
  }
  const along = (small: number, same: number): number[] => {
    const out: number[] = [];
    let value = 0;
    for (const flag of flags) {
      if ((flag & small) !== 0)
        value += (flag & same) !== 0 ? glyf.getUint8(at++) : -glyf.getUint8(at++);
      else if ((flag & same) === 0) {
        value += glyf.getInt16(at);
        at += 2;
      }
      out.push(value);
    }
    return out;
  };
  const xs = along(2, 16);
  const ys = along(4, 32);
  const contours: Point[][] = [];
  for (let i = 0, first = 0; i < count; i++) {
    const last = ends[i] as number;
    const points: Point[] = [];
    for (let k = first; k <= last && k < total; k++) {
      points.push({ x: xs[k] as number, y: ys[k] as number, on: ((flags[k] as number) & 1) !== 0 });
    }
    contours.push(points);
    first = last + 1;
  }
  return contours;
}

function partsOf(glyf: DataView, from: number, read: (glyph: number) => Point[][]): Point[][] {
  const out: Point[][] = [];
  let at = from;
  for (;;) {
    const flags = glyf.getUint16(at);
    const part = read(glyf.getUint16(at + 2));
    at += 4;
    const words = (flags & 1) !== 0;
    let [dx, dy] = words
      ? [glyf.getInt16(at), glyf.getInt16(at + 2)]
      : [glyf.getInt8(at), glyf.getInt8(at + 1)];
    if ((flags & 2) === 0) {
      /* Not a distance but two points to be laid on each other: one of what is there, one of the part. */
      const [there, here] = words
        ? [glyf.getUint16(at), glyf.getUint16(at + 2)]
        : [glyf.getUint8(at), glyf.getUint8(at + 1)];
      const [a, b] = [out.flat()[there], part.flat()[here]];
      [dx, dy] = a === undefined || b === undefined ? [0, 0] : [a.x - b.x, a.y - b.y];
    }
    at += words ? 4 : 2;
    const scale = (offset: number): number => glyf.getInt16(at + offset) / 16384;
    let [xx, xy, yx, yy] = [1, 0, 0, 1];
    if ((flags & 8) !== 0) {
      xx = yy = scale(0);
      at += 2;
    } else if ((flags & 0x40) !== 0) {
      [xx, yy] = [scale(0), scale(2)];
      at += 4;
    } else if ((flags & 0x80) !== 0) {
      [xx, xy, yx, yy] = [scale(0), scale(2), scale(4), scale(6)];
      at += 8;
    }
    for (const contour of part) {
      out.push(
        contour.map(({ x, y, on }) => ({ x: x * xx + y * yx + dx, y: x * xy + y * yy + dy, on })),
      );
    }
    if ((flags & 0x20) === 0) return out;
  }
}

function contourOf(points: readonly Point[]): GlyphContour | null {
  const n = points.length;
  if (n < 2) return null;
  const at = (i: number): Point => points[i % n] as Point;
  const between = (a: Point, b: Point): Point => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    on: true,
  });
  let first = points.findIndex(({ on }) => on);
  /* All of them controlling, as a circle may be drawn: it starts halfway between two. */
  const start = first < 0 ? between(at(n - 1), at(0)) : at(first);
  if (first < 0) first = n - 1;
  const runs: number[][] = [];
  for (let i = 1; i <= n; i++) {
    const point = at(first + i);
    if (point.on) {
      runs.push([point.x, point.y]);
      continue;
    }
    const next = i === n ? start : at(first + i + 1);
    const end = next.on ? next : between(point, next);
    runs.push([point.x, point.y, end.x, end.y]);
    if (next.on) i++;
  }
  return { x: start.x, y: start.y, runs };
}
