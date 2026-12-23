/**
 * Where the locks of a cut lie on somebody: over their skin, and never in it.
 *
 * A cut was grown on one head and each lock is kept as its way from where it takes root, so on any other head it dips under the skin where that head is
 * rounder, and at a parting it did on its own: whole locks ran three millimetres deep, which is hair nobody sees and a bare patch where it should be. So
 * every place of a lock that is under the skin of whoever has it, or too near to be drawn over it, is lifted out along the way the skin faces there.
 *
 * It looks at the nearest point of the skin and not at the nearest face, which is right to a tenth of a millimetre on a head and would not be on a nose.
 */
import type { Cut } from './cut.ts';

/** How far over the skin hair lies from a little way off its root, and how far it may be lifted at all, in metres. */
const [OVER, MOST] = [0.0016, 0.009];
/** And the edges of a card, which is wide and lies askew: over the skin by next to nothing, or one side of it is under. */
const BARELY = 0.0005;
/** No skin farther from a place than this has a say in it. */
const CELL = 0.01;

const key = (x: number, y: number, z: number): number => (x * 1024 + y) * 1024 + z;

/** The skin of a head and its neck, to be kept out of. What hangs lower lies on what is worn, and goes with it. */
export class HeadSkin {
  private readonly cells = new Map<number, number[]>();
  private readonly cell: number;

  constructor(
    private readonly points: Float32Array,
    /** Which way it faces at each. */
    private readonly normals: Float32Array,
    /** How large the head is, where the one a cut was made on is 1. */
    readonly size: number,
    /** Nothing under this has a say. */
    lowest: number,
  ) {
    this.cell = CELL * size;
    for (let i = 0; i < points.length; i += 3) {
      if ((points[i + 1] as number) < lowest) continue;
      const c = key(
        this.of(points[i] as number),
        this.of(points[i + 1] as number),
        this.of(points[i + 2] as number),
      );
      const have = this.cells.get(c);
      if (have === undefined) this.cells.set(c, [i]);
      else have.push(i);
    }
  }

  private of(v: number): number {
    return Math.floor(v / this.cell) + 512;
  }

  /** Lift the place that begins at `o` to be at least `over` metres out of it. */
  clear(line: Float32Array | number[], o: number, over: number): void {
    const { points, normals, cell, size } = this;
    const [x, y, z] = [line[o] as number, line[o + 1] as number, line[o + 2] as number];
    let [near, best] = [-1, cell * cell];
    const [a, b, c] = [this.of(x), this.of(y), this.of(z)];
    for (let u = a - 1; u <= a + 1; u += 1)
      for (let v = b - 1; v <= b + 1; v += 1)
        for (let w = c - 1; w <= c + 1; w += 1) {
          const have = this.cells.get(key(u, v, w));
          if (have === undefined) continue;
          for (const i of have) {
            const d =
              ((points[i] as number) - x) ** 2 +
              ((points[i + 1] as number) - y) ** 2 +
              ((points[i + 2] as number) - z) ** 2;
            if (d < best) [near, best] = [i, d];
          }
        }
    if (near < 0) return;
    const [p, q, r] = [
      normals[near] as number,
      normals[near + 1] as number,
      normals[near + 2] as number,
    ];
    const is =
      (x - (points[near] as number)) * p +
      (y - (points[near + 1] as number)) * q +
      (z - (points[near + 2] as number)) * r;
    const lift = Math.min(MOST * size, over * size - is);
    if (lift <= 0) return;
    line[o] = x + p * lift;
    line[o + 1] = y + q * lift;
    line[o + 2] = z + r * lift;
  }
}

/** The skin under a cut, as far down as it takes root and a little farther. */
export function skinUnder(
  { on }: Pick<Cut, 'on'>,
  points: Float32Array,
  normals: Float32Array,
  size: number,
): HeadSkin {
  let low = Infinity;
  for (let k = 0; k < on.length; k += 1)
    low = Math.min(low, points[(on[k] as number) * 3 + 1] as number);
  return new HeadSkin(points, normals, size, low - 0.04);
}

/** Every place of every lock over `skin`. The first of each is where it takes root, which stays on it. `points` is that skin's. */
export function layOn(
  { on, at }: Pick<Cut, 'on' | 'at'>,
  steps: number,
  points: Float32Array,
  skin: HeadSkin,
): Float32Array {
  const n = steps + 1;
  const line = new Float32Array(at.length);
  for (let k = 0; k < on.length; k += 1) {
    const root = (on[k] as number) * 3;
    let gone = 0;
    for (let s = 0; s < n; s += 1) {
      const o = (k * n + s) * 3;
      for (let c = 0; c < 3; c += 1)
        line[o + c] = (points[root + c] as number) + (at[o + c] as number) * skin.size;
      if (s === 0) {
        skin.clear(line, o, 0);
        continue;
      }
      gone += Math.hypot(
        (at[o] as number) - (at[o - 3] as number),
        (at[o + 1] as number) - (at[o - 2] as number),
        (at[o + 2] as number) - (at[o - 1] as number),
      );
      skin.clear(line, o, OVER * Math.min(1, gone / 0.004));
    }
  }
  return line;
}

/** And every corner of the cards made along them, from the one that begins at `from`. */
export function liftCards(corners: number[], from: number, skin: HeadSkin): void {
  for (let o = from; o < corners.length; o += 3) skin.clear(corners, o, BARELY);
}
