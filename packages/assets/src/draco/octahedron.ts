/**
 * Directions as Draco keeps them: a unit vector pushed onto an octahedron, and the octahedron unfolded into a
 * square of whole numbers, so that a normal is two of them and near ones are near.
 */
import { refuse, type DracoReader } from './bits.ts';
import type { Mend } from './predict.ts';

export class Octahedron {
  /** The last place along a side, and the middle one. */
  readonly last: number;
  readonly middle: number;

  constructor(bits: number) {
    if (bits < 2 || bits > 30) refuse(`directions of ${bits} bits`);
    this.last = 2 ** bits - 2;
    this.middle = this.last / 2;
  }

  /** A vector of any length brought onto the octahedron, in whole numbers, in place. */
  onto(v: number[]): void {
    const { middle } = this;
    const [x, y, z] = v as [number, number, number];
    const size = Math.abs(x) + Math.abs(y) + Math.abs(z);
    if (size === 0) {
      v[0] = middle;
      return;
    }
    const nx = Math.trunc((x * middle) / size);
    const ny = Math.trunc((y * middle) / size);
    const nz = middle - Math.abs(nx) - Math.abs(ny);
    v[0] = nx;
    v[1] = ny;
    v[2] = z >= 0 ? nz : -nz;
  }

  /** Where on the unfolded square a point of the octahedron is. */
  place(v: readonly number[], out: number[]): void {
    const { last, middle } = this;
    const [x, y, z] = v as [number, number, number];
    let s: number;
    let t: number;
    if (x >= 0) {
      s = y + middle;
      t = z + middle;
    } else {
      s = y < 0 ? Math.abs(z) : last - Math.abs(z);
      t = z < 0 ? Math.abs(y) : last - Math.abs(y);
    }
    /* Along the square's border two places are one direction, and one of them is the one that is written. */
    if ((s === 0 && t === 0) || (s === 0 && t === last) || (s === last && t === 0)) s = t = last;
    else if (s === 0 && t > middle) t = 2 * middle - t;
    else if (s === last && t < middle) t = 2 * middle - t;
    else if (t === last && s < middle) s = 2 * middle - s;
    else if (t === 0 && s > middle) s = 2 * middle - s;
    out[0] = s;
    out[1] = t;
  }

  /** The unit vector at a place, into `out[at…]`. */
  direction(s: number, t: number, out: Float32Array, at: number): void {
    let y = (s * 2) / this.last - 1;
    let z = (t * 2) / this.last - 1;
    const x = 1 - Math.abs(y) - Math.abs(z);
    const over = Math.max(-x, 0);
    y += y < 0 ? over : -over;
    z += z < 0 ? over : -over;
    const size = Math.hypot(x, y, z);
    out[at] = size < 1e-6 ? 0 : x / size;
    out[at + 1] = size < 1e-6 ? 0 : y / size;
    out[at + 2] = size < 1e-6 ? 0 : z / size;
  }
}

/**
 * Directions put right on the square: what was foretold is first folded into its inner diamond and turned into
 * one quarter of that, where the mistakes are smallest, and then both are undone.
 */
export class Turned implements Mend {
  readonly whole = true;
  readonly octahedron: Octahedron;
  private readonly span: number;

  constructor(reader: DracoReader) {
    this.span = reader.i32();
    reader.i32();
    this.octahedron = new Octahedron(Math.floor(Math.log2(Math.max(this.span, 1))) + 1);
  }

  mend(foretold: ArrayLike<number>, from: number, out: Int32Array, at: number): void {
    const { middle } = this.octahedron;
    const p: [number, number] = [
      (foretold[from] as number) - middle,
      (foretold[from + 1] as number) - middle,
    ];
    const inner = Math.abs(p[0]) + Math.abs(p[1]) <= middle;
    if (!inner) this.fold(p);
    const corner = (p[0] === 0 && p[1] === 0) || (p[0] < 0 && p[1] <= 0);
    const turns = corner ? 0 : quarters(p);
    turn(p, turns);
    p[0] = this.round(p[0] + (out[at] as number));
    p[1] = this.round(p[1] + (out[at + 1] as number));
    turn(p, (4 - turns) & 3);
    if (!inner) this.fold(p);
    out[at] = p[0] + middle;
    out[at + 1] = p[1] + middle;
  }

  private round(value: number): number {
    const { middle } = this.octahedron;
    return value > middle ? value - this.span : value < -middle ? value + this.span : value;
  }

  /** The inner diamond and the four corners outside it changed for each other. */
  private fold(p: [number, number]): void {
    const { middle } = this.octahedron;
    const [s, t] = p;
    let ss: number;
    let st: number;
    if (s >= 0 && t >= 0) ss = st = 1;
    else if (s <= 0 && t <= 0) ss = st = -1;
    else {
      ss = s > 0 ? 1 : -1;
      st = t > 0 ? 1 : -1;
    }
    const us = 2 * s - ss * middle;
    const ut = 2 * t - st * middle;
    const [fs, ft] = ss * st >= 0 ? [-ut, -us] : [ut, us];
    p[0] = Math.trunc((fs + ss * middle) / 2);
    p[1] = Math.trunc((ft + st * middle) / 2);
  }
}

function quarters([x, y]: readonly [number, number]): number {
  if (x === 0) return y === 0 ? 0 : y > 0 ? 3 : 1;
  if (x > 0) return y >= 0 ? 2 : 1;
  return y <= 0 ? 0 : 3;
}

function turn(p: [number, number], quartersBy: number): void {
  const [x, y] = p;
  if (quartersBy === 1) [p[0], p[1]] = [y, -x];
  else if (quartersBy === 2) [p[0], p[1]] = [-x, -y];
  else if (quartersBy === 3) [p[0], p[1]] = [-y, x];
}
