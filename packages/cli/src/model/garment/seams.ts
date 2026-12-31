/**
 * Where a garment is sewn together, and where it is gathered. One responsibility: those lines and those ends, told of any garment by the body that wears it.
 *
 * A tailor cuts a shirt out of a front, a back and two sleeves, and trousers out of four pieces, so there is a line down each side, over each shoulder and round each armhole, down both sides of a leg and through the fork. **A garment that has none of
 * them looks poured.** Each line is told as how far every corner is from it, in metres and less than nought on its one side, so that whoever draws it can draw it as fine as a texel is.
 *
 * What it gives up is a cut with darts and yokes. What would make it wrong is somebody who does not stand upright as they were built.
 */
import type { MeshData } from '@driftengine/drft';
import type { Measured } from './body.ts';
import { sheetOf } from './cut.ts';
import { smooth } from './sew.ts';

type V = readonly [number, number, number];
/** So tall a slice of it is looked at to find its middle from front to back, in metres. */
const SLICE = 0.03;
/** An end is gathered over so much of it above its cuff, in metres. */
const OVER = 0.16;
/** Where no line is, a corner is this far from one. */
const NOWHERE = 1;

/** The lines a garment is sewn by. */
export function seamsOf(
  mesh: MeshData,
  { limbs, thighs, hipY, alongArm }: Measured,
): readonly Float32Array[] {
  const { held, positions: p } = sheetOf(mesh, false);
  const at = (v: number): V => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
  const shares = (of: readonly boolean[]): Float32Array =>
    Float32Array.from(held, (own) => {
      let sum = 0;
      for (const [j, w] of own) if (of[j]) sum += w;
      return sum;
    });
  const arms = limbs.map(({ own }) => shares(own));
  const legs = limbs.map(({ leg }) => shares(leg));
  const isTop = arms.some((arm) => arm.some((share) => share > 0.5));
  const middle = (thighs[0][0] + thighs[1][0]) / 2;
  /* Which piece of a slice a corner is of: the trunk, or one leg or the other below where they part. */
  const pieceOf = (v: number): number => {
    const [left, right] = [legs[0]![v]!, legs[1]![v]!];
    return !isTop && at(v)[1] < hipY - 0.06 ? (left > right ? 1 : 2) : 0;
  };
  const slices = new Map<string, [number, number]>();
  for (let v = 0; v < held.length; v += 1) {
    if (arms.some((arm) => arm[v]! > 0.3)) continue;
    const [, y, z] = at(v);
    const key = `${pieceOf(v)},${Math.floor(y / SLICE)}`;
    const own = slices.get(key) ?? [Infinity, -Infinity];
    slices.set(key, [Math.min(own[0], z), Math.max(own[1], z)]);
  }
  /** Half way from its front to its back at a height, between the slices there. */
  const half = (piece: number, y: number): number => {
    const from = y / SLICE - 0.5;
    const [low, t] = [Math.floor(from), from - Math.floor(from)];
    const of = (n: number): number | undefined => {
      const own = slices.get(`${piece},${n}`);
      return own === undefined ? undefined : (own[0] + own[1]) / 2;
    };
    const [a, b] = [of(low), of(low + 1)];
    return a === undefined ? (b ?? 0) : b === undefined ? a : a + (b - a) * t;
  };
  const count = held.length;
  const line = (told: (v: number) => number): Float32Array =>
    Float32Array.from({ length: count }, (_, v) => told(v));
  const sides = line((v) => {
    const [, y, z] = at(v);
    return arms.some((arm) => arm[v]! > 0.5) ? NOWHERE : z - half(pieceOf(v), y);
  });
  if (!isTop) return [sides, line((v) => (at(v)[1] < hipY - 0.1 ? NOWHERE : at(v)[0] - middle))];
  return [
    sides,
    ...limbs.map(({ line: arm }, i) =>
      line((v) =>
        arms[i]![v]! < 0.15
          ? -NOWHERE
          : alongArm(arm, at(v)) - 0.004 - 0.06 * (0.62 - arms[i]![v]!),
      ),
    ),
    /* Under a sleeve, along all of it. */
    ...limbs.map(({ line: arm }, i) =>
      line((v) => {
        const q = at(v);
        if (arms[i]![v]! < 0.5 || mesh.normals[v * 3 + 1]! > 0.25) return NOWHERE;
        const t = alongArm(arm, q);
        const upper = Math.hypot(...arm[1].map((x, c) => x - arm[0][c]!));
        const [a, b, u] =
          t < upper
            ? [arm[0], arm[1], t / upper]
            : [arm[1], arm[2], (t - upper) / Math.hypot(...arm[2].map((x, c) => x - arm[1][c]!))];
        return q[2] - (a[2] + (b[2] - a[2]) * u);
      }),
    ),
  ];
}

/** How much longer a sleeve or a leg is sewn over its cuff than it lies, `much` of its own length, and which way that is. */
export function gatheredOver(mesh: MeshData, { limbs, hipY, alongArm }: Measured, much: number) {
  const { positions: p } = mesh;
  let low = Infinity;
  for (const v of mesh.indices) low = Math.min(low, p[v * 3 + 1]!);
  const ends = limbs.map(({ line }) => {
    let far = 0;
    for (const v of mesh.indices) {
      const q: V = [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
      if (nearArm(line, q)) far = Math.max(far, alongArm(line, q));
    }
    return far;
  });
  const isTop = ends.some((far) => far > 0.05);
  return (x: number, y: number, z: number): { readonly much: number; readonly along: V } | null => {
    const q: V = [x, y, z];
    if (isTop) {
      for (const [i, { line }] of limbs.entries()) {
        if (ends[i]! < 0.05 || !nearArm(line, q)) continue;
        const over = ends[i]! - alongArm(line, q);
        const upper = Math.hypot(...line[1].map((c, k) => c - line[0][k]!));
        const [a, b] = alongArm(line, q) < upper ? [line[0], line[1]] : [line[1], line[2]];
        const way = b.map((c, k) => c - a[k]!);
        const long = Math.hypot(...way) || 1;
        return over > OVER
          ? null
          : {
              much: much * smooth((OVER - over) / 0.05),
              along: way.map((c) => c / long) as unknown as V,
            };
      }
      return null;
    }
    if (y > low + OVER || low > hipY - 0.3) return null;
    return { much: much * smooth((low + OVER - y) / 0.05), along: [0, 1, 0] };
  };
}
/** Whether a place is round an arm and not beside it: within a hand's breadth of its line. */
function nearArm(line: readonly [V, V, V], q: V): boolean {
  const off = (a: V, b: V): number => {
    const e = b.map((x, c) => x - a[c]!);
    const l = e.reduce((sum, x) => sum + x * x, 0) || 1;
    const t = Math.max(
      0.06,
      Math.min(1, q.reduce((sum, x, c) => sum + (x - a[c]!) * e[c]!, 0) / l),
    );
    return Math.hypot(...q.map((x, c) => x - a[c]! - e[c]! * t));
  };
  return Math.min(off(line[0], line[1]), off(line[1], line[2])) < 0.085;
}
