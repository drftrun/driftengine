/**
 * What a Draco attribute's numbers were foretold to be, so that only the mistakes had to be written: from
 * the value before, from the parallelogram a neighbouring face makes, from how a texture lies on the
 * positions under it, or from the faces round a normal.
 *
 * Every step is in whole numbers, and has to be, down to which way a division rounds: one value foretold
 * differently from how it was written is wrong, and so is every one foretold from it.
 */
import { BitCoder, refuse, type DracoReader } from './bits.ts';
import { NONE, beforeOf, nextOf, swingLeft, swingRight, type Corners } from './corners.ts';
import type { Order } from './order.ts';
import type { Octahedron } from './octahedron.ts';

/** How a mistake is put right: added and wrapped into a range, or turned on an octahedron. */
export interface Mend {
  /** Whether mistakes are written as they are, rather than folded to be small. */
  readonly whole: boolean;
  /** `out[at…]` from what was foretold, `foretold[from…]`, and the mistake already there. */
  mend(foretold: ArrayLike<number>, from: number, out: Int32Array, at: number): void;
}

/** Foretold by nothing, and written as what it is added to. */
export class Added implements Mend {
  readonly whole = false;
  constructor(private readonly parts: number) {}
  mend(foretold: ArrayLike<number>, from: number, out: Int32Array, at: number): void {
    for (let c = 0; c < this.parts; c++) {
      out[at + c] = (out[at + c] as number) + (foretold[from + c] as number);
    }
  }
}

/** Added, and brought round into the range the values have. */
export class Wrapped implements Mend {
  readonly whole = false;
  private readonly least: number;
  private readonly most: number;
  constructor(
    private readonly parts: number,
    reader: DracoReader,
  ) {
    this.least = reader.i32();
    this.most = reader.i32();
    if (this.least > this.most) refuse('a range that ends before it begins');
  }
  mend(foretold: ArrayLike<number>, from: number, out: Int32Array, at: number): void {
    const { least, most } = this;
    const range = 1 + most - least;
    for (let c = 0; c < this.parts; c++) {
      const near = Math.min(Math.max(foretold[from + c] as number, least), most);
      const value = near + (out[at + c] as number);
      out[at + c] = value > most ? value - range : value < least ? value + range : value;
    }
  }
}

/** Where a predictor finds what it needs: the mesh as the attribute sees it, and the order of its values. */
export interface Surface {
  readonly mesh: Corners;
  readonly order: Order;
  /** The position at a value's place, in whole numbers, into `out`. */
  position(place: number, out: number[]): void;
}

/** A way of foretelling: what it reads of its own, and then every value put right in its turn. */
export type Predictor = (out: Int32Array, parts: number, mend: Mend) => void;

/** Each from the one before it. */
export const fromBefore: Predictor = (out, parts, mend) => {
  mend.mend(new Int32Array(parts), 0, out, 0);
  for (let at = parts; at < out.length; at += parts) mend.mend(out, at - parts, out, at);
};

/** The fourth corner of the parallelogram the face across from `corner` makes, or whether it is known. */
function parallelogram(
  { mesh, order }: Surface,
  place: number,
  corner: number,
  out: Int32Array,
  parts: number,
  into: Int32Array,
): boolean {
  const across = mesh.across(corner);
  if (across === NONE) return false;
  const far = order.places[mesh.vertexOf(across)] as number;
  const next = order.places[mesh.vertexOf(nextOf(across))] as number;
  const before = order.places[mesh.vertexOf(beforeOf(across))] as number;
  if (far >= place || next >= place || before >= place) return false;
  if (far === NONE || next === NONE || before === NONE) return false;
  for (let c = 0; c < parts; c++) {
    into[c] =
      (out[next * parts + c] as number) +
      (out[before * parts + c] as number) -
      (out[far * parts + c] as number);
  }
  return true;
}

export function fromParallelogram(surface: Surface): Predictor {
  return (out, parts, mend) => {
    const foretold = new Int32Array(parts);
    mend.mend(foretold, 0, out, 0);
    surface.order.corners.forEach((corner, place) => {
      if (place === 0) return;
      const at = place * parts;
      if (parallelogram(surface, place, corner, out, parts, foretold))
        mend.mend(foretold, 0, out, at);
      else mend.mend(out, at - parts, out, at);
    });
  };
}

/** The average of as many as four parallelograms, but for those across a crease. */
export function fromSeveral(surface: Surface, reader: DracoReader): Predictor {
  const creases = [1, 2, 3, 4].map(() => {
    const flags = new Uint8Array(reader.varint());
    if (flags.length === 0) return flags;
    const coder = new BitCoder(reader);
    for (let i = 0; i < flags.length; i++) flags[i] = coder.next() ? 1 : 0;
    return flags;
  });
  return (out, parts, mend) => {
    const { mesh } = surface;
    const each = [1, 2, 3, 4].map(() => new Int32Array(parts));
    const used = [0, 0, 0, 0];
    const sum = new Int32Array(parts);
    mend.mend(sum, 0, out, 0);
    surface.order.corners.forEach((start, place) => {
      if (place === 0) return;
      const at = place * parts;
      let found = 0;
      let left = true;
      for (let corner = start; corner !== NONE;) {
        if (parallelogram(surface, place, corner, out, parts, each[found] as Int32Array)) found++;
        if (found === 4) break;
        corner = left ? swingLeft(mesh, corner) : swingRight(mesh, corner);
        if (corner === start) break;
        if (corner === NONE && left) {
          left = false;
          corner = swingRight(mesh, start);
        }
      }
      let kept = 0;
      sum.fill(0);
      for (let i = 0; i < found; i++) {
        const flags = creases[found - 1] as Uint8Array;
        const flag =
          (used[found - 1] as number) < flags.length ? flags[used[found - 1] as number] : 1;
        used[found - 1] = (used[found - 1] as number) + 1;
        if (flag === 1) continue;
        kept++;
        for (let c = 0; c < parts; c++)
          sum[c] = (sum[c] as number) + ((each[i] as Int32Array)[c] as number);
      }
      if (kept === 0) {
        mend.mend(out, at - parts, out, at);
        return;
      }
      for (let c = 0; c < parts; c++) sum[c] = Math.trunc((sum[c] as number) / kept);
      mend.mend(sum, 0, out, at);
    });
  };
}

/** Past this a whole number in a float is not itself any more. */
const EXACT = 2 ** 53;

/** A whole division, rounded towards nothing. */
function divide(a: number, b: number): number {
  const about = Math.trunc(a / b);
  const rest = a - about * b;
  if (rest === 0) return about;
  const past = rest < 0 !== a < 0;
  if (past) return about - Math.sign(a);
  return Math.abs(rest) < b ? about : about + Math.sign(a);
}

/** The whole part of a square root of a number below `EXACT`. */
function rootOf(value: number): number {
  let root = Math.floor(Math.sqrt(value));
  while (root * root > value) root--;
  while ((root + 1) ** 2 <= value) root++;
  return root;
}

/** The three points and two texture places a third one is foretold from, with the edge between the two. */
interface Face {
  readonly tip: readonly number[];
  readonly next: readonly number[];
  readonly before: readonly number[];
  readonly start: readonly [number, number];
  readonly edge: readonly [number, number];
}

/**
 * The place `face.tip` has in the texture, on the side `sign` says, into `out`; or false where the edge has no
 * length in space to measure by.
 */
function acrossFace(
  { tip, next, before, start, edge }: Face,
  sign: number,
  out: number[],
): boolean {
  let long = 0;
  let along = 0;
  let most = 0;
  for (let c = 0; c < 3; c++) {
    const e = (before[c] as number) - (next[c] as number);
    const t = (tip[c] as number) - (next[c] as number);
    long += e * e;
    along += e * t;
    most = Math.max(most, Math.abs(e));
  }
  if (long === 0) return false;
  let off = 0;
  if (Math.abs(along) * most < EXACT) {
    for (let c = 0; c < 3; c++) {
      const e = (before[c] as number) - (next[c] as number);
      off += ((tip[c] as number) - (next[c] as number) - divide(along * e, long)) ** 2;
    }
  } else off = EXACT;
  const furthest = Math.max(Math.abs(edge[0]), Math.abs(edge[1]));
  const reach =
    Math.max(Math.abs(start[0]), Math.abs(start[1])) * long + Math.abs(along) * furthest;
  if (off * long >= EXACT || reach + furthest * Math.sqrt(off * long) >= EXACT) {
    acrossWide({ tip, next, before, start, edge }, sign, out);
    return true;
  }
  /* The edge turned a quarter, as long as the tip is off it. */
  const away = rootOf(off * long) * sign;
  out[0] = divide(start[0] * long + along * edge[0] + edge[1] * away, long);
  out[1] = divide(start[1] * long + along * edge[1] - edge[0] * away, long);
  return true;
}

/**
 * The same in whole numbers of sixty-four bits, for a mesh kept so finely that a product does not fit a float.
 * **Wrapped where theirs wrap**: the encoder foretold with the same overflow, and what it wrote is the mistake
 * from that.
 */
function acrossWide({ tip, next, before, start, edge }: Face, sign: number, out: number[]): void {
  const signed = (value: bigint): bigint => BigInt.asIntN(64, value);
  const e = before.map((value, c) => BigInt(value - (next[c] as number)));
  const t = tip.map((value, c) => BigInt(value - (next[c] as number)));
  const sum = (values: bigint[]): bigint => values.reduce((total, value) => total + value, 0n);
  const long = sum(e.map((value) => value * value));
  const along = signed(sum(e.map((value, c) => value * (t[c] as bigint))));
  const off = sum(t.map((value, c) => (value - signed(along * (e[c] as bigint)) / long) ** 2n));
  const area = BigInt.asUintN(64, off * long);
  let root = BigInt(Math.floor(Math.sqrt(Number(area))));
  while (root * root > area) root--;
  while ((root + 1n) * (root + 1n) <= area) root++;
  const away = root * BigInt(sign);
  const [u, v] = [BigInt(edge[0]), BigInt(edge[1])];
  const place = (from: number, step: bigint, turned: bigint): number =>
    Number(BigInt.asIntN(32, signed(BigInt(from) * long + along * step + turned) / long));
  out[0] = place(start[0], u, signed(v * away));
  out[1] = place(start[1], v, signed(-u * away));
}

/**
 * Where the third corner of a face is in a texture, from where the other two are and the shape the face has
 * in space. That leaves two answers, one each side of the edge, and which it was is written.
 */
export function fromPositions(surface: Surface, reader: DracoReader): Predictor {
  const sides = new Uint8Array(reader.i32());
  const coder = new BitCoder(reader);
  let side = 1;
  for (let i = 0; i < sides.length; i++) {
    if (!coder.next()) side = 1 - side;
    sides[i] = side;
  }
  return (out, parts, mend) => {
    if (parts !== 2) refuse(`a texture coordinate of ${parts} parts`);
    const { mesh, order } = surface;
    const [tip, next, before]: [number[], number[], number[]] = [[], [], []];
    const foretold = [0, 0];
    let left = sides.length;
    const uv = (place: number, c: number): number => out[place * 2 + c] as number;

    order.corners.forEach((corner, place) => {
      const n = order.places[mesh.vertexOf(nextOf(corner))] as number;
      const b = order.places[mesh.vertexOf(beforeOf(corner))] as number;
      const [known, knownBefore] = [n !== NONE && n < place, b !== NONE && b < place];
      const from = known ? n : place - 1;
      foretold[0] = from < 0 ? 0 : uv(from, 0);
      foretold[1] = from < 0 ? 0 : uv(from, 1);
      if (known && knownBefore) {
        const edge = [uv(b, 0) - uv(n, 0), uv(b, 1) - uv(n, 1)] as const;
        if (edge[0] === 0 && edge[1] === 0) {
          foretold[0] = uv(b, 0);
          foretold[1] = uv(b, 1);
        } else {
          surface.position(place, tip);
          surface.position(n, next);
          surface.position(b, before);
          const start = [uv(n, 0), uv(n, 1)] as const;
          const sign = sides[left - 1] === 1 ? 1 : -1;
          /* A side is used up only where the face could say anything. */
          if (acrossFace({ tip, next, before, start, edge }, sign, foretold)) {
            if (left-- === 0) refuse('a texture on neither side of an edge');
          }
        }
      }
      mend.mend(foretold, 0, out, place * 2);
    });
  };
}

/** A normal from the faces round its vertex, each by its area. */
export function fromFaces(surface: Surface, octahedron: Octahedron, flips: BitCoder): Predictor {
  return (out, parts, mend) => {
    if (parts !== 2) refuse(`a normal of ${parts} parts`);
    const { mesh, order } = surface;
    const [centre, next, before]: [number[], number[], number[]] = [[], [], []];
    const at = (corner: number, into: number[]): void =>
      surface.position(order.places[mesh.vertexOf(corner)] as number, into);
    const normal = [0, 0, 0];
    const foretold = [0, 0];
    order.corners.forEach((start, place) => {
      at(start, centre);
      normal.fill(0);
      let left = true;
      for (let corner = start; corner !== NONE;) {
        at(nextOf(corner), next);
        at(beforeOf(corner), before);
        const ax = (next[0] as number) - (centre[0] as number);
        const ay = (next[1] as number) - (centre[1] as number);
        const az = (next[2] as number) - (centre[2] as number);
        const bx = (before[0] as number) - (centre[0] as number);
        const by = (before[1] as number) - (centre[1] as number);
        const bz = (before[2] as number) - (centre[2] as number);
        normal[0] = (normal[0] as number) + ay * bz - az * by;
        normal[1] = (normal[1] as number) + az * bx - ax * bz;
        normal[2] = (normal[2] as number) + ax * by - ay * bx;
        corner = left ? swingLeft(mesh, corner) : swingRight(mesh, corner);
        if (corner === start) break;
        if (corner === NONE && left) {
          left = false;
          corner = swingRight(mesh, start);
        }
      }
      const size =
        Math.abs(normal[0] as number) +
        Math.abs(normal[1] as number) +
        Math.abs(normal[2] as number);
      const limit = 2 ** 29;
      if (size > limit) {
        const by = Math.trunc(size / limit);
        for (let c = 0; c < 3; c++) normal[c] = divide(normal[c] as number, by);
      }
      octahedron.onto(normal);
      if (flips.next()) for (let c = 0; c < 3; c++) normal[c] = -(normal[c] as number);
      octahedron.place(normal, foretold);
      mend.mend(foretold, 0, out, place * 2);
    });
  };
}
