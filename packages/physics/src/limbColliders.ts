/**
 * What cloth is kept out of, as thick as somebody is in what they have on: capsules along their bones, measured by the mesh those bones move.
 *
 * A leg by itself is thinner than a leg in trousers, and the difference is where trousers show through a coat. Measured, it is right for
 * whoever it is and whatever they wear, and nobody has to say.
 *
 * **And where a limb begins no thicker than what is worn over it leaves room for**, where that is told: a thigh begins inside a hip, whose skin
 * is far out behind, and a capsule as thick as that is round. A coat was pushed 5 cm off its own hips by it before anybody moved.
 *
 * Thinner than most of its measure it is not made, or a leg that goes up comes through a tight skirt; so where that still is too thick for what is worn, it begins farther in instead, where its far side is all but level with the cloth. Left where it was it
 * stood three centimetres out of a coat's hips, which was then cut as wide as that: a ledge under the belt.
 *
 * **It lies where the flesh is and not on the bone.** A thigh hangs behind its bone at the hip and round it at the knee, and a capsule on the bone has
 * to be as thick as the farther side of it, which holds a coat off the nearer.
 */
import { lengthOf } from './lengthOf.ts';
import type { ClothCollider } from './skinnedClothSetup.ts';
import { cross, dot, half, less, placeOf, plus, unit } from './threes.ts';
import type { V } from './threes.ts';

/** One of them: along a bone, or a ball at the beginning of it. */
export interface Limb {
  /** The joint it begins at, whose skin it is measured by, and the one it goes to. */
  readonly from: number;
  readonly to: number;
  /**
   * Joints that hold some of the same flesh: the ones its turn is shared out over (`JointFollow`), as a hip's is for the top of a thigh. One
   * that is not named here is no part of the limb, which is then as thin as what is left of it.
   */
  readonly with?: readonly number[];
  /** The joint it rides, where that is not `from`: a seat stays on the hips when a leg goes up. */
  readonly on?: number;
  /** A ball at `from` instead: broader than it is deep, as a seat is, so a little less than it measures. */
  readonly isBall?: boolean;
  /** And drawn out to the one at the beginning of another limb: a seat is a bar from hip to hip, and two balls leave a hole between them. */
  readonly across?: {
    readonly from: number;
    readonly to: number;
    readonly with?: readonly number[];
  };
  /** Two of them, met in the middle, and measured there as well: a thigh in trousers and a calf are thicker than a line between their ends. */
  readonly isHalved?: boolean;
  /** How thick it is where too little of the mesh is on it to measure. */
  readonly radius?: number;
  /** How hard cloth slides on it: see `ClothCollider.friction`. */
  readonly friction?: number;
  /** That it only pushes to a side: see `ClothCollider.isAside`. */
  readonly isAside?: boolean;
}

/** What is measured: rest positions, and four joints and weights a point, as `MeshData` has them. */
export interface LimbMesh {
  readonly positions: Float32Array;
  readonly joints: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
}

/** What is worn over them, where it was modelled: the points that hang free, and how far off a limb they are to lie. */
export interface WornOver {
  readonly positions: ArrayLike<number>;
  readonly gap: number;
}

/** As thick as all but the farthest twentieth of it, so that a buckle is not. */
const KEPT = 0.95;
/** So few points say nothing. */
const FEWEST = 20;
const BALL = 0.9;

/** Capsules along somebody's bones, and balls at them, as thick as their mesh is there: what cloth on them is kept out of. */
export function limbColliders(
  mesh: LimbMesh,
  inverseBind: Float32Array,
  limbs: readonly Limb[],
  over?: WornOver,
): ClothCollider[] {
  const boneOf = (from: number, to: number): { a: V; line: V; long: number } => {
    const a = placeOf(inverseBind, from);
    const line = less(placeOf(inverseBind, to), a);
    return { a, line, long: lengthOf(...line) };
  };
  return limbs.flatMap((limb) => {
    const { from, to, on = from, isBall = false, isHalved = false, across } = limb;
    const holds = [from, ...(limb.with ?? [])];
    const { a, line, long } = boneOf(from, to);
    const told = (joint: number, found: Flesh | undefined): Flesh => {
      if (found !== undefined) return found;
      if (limb.radius !== undefined) return { off: [0, 0, 0], radius: limb.radius };
      throw new Error(
        `limb colliders: joint ${joint} moves too little of the mesh to measure, and has no radius`,
      );
    };
    const [first, middle, last] = measured(mesh, holds, a, line, long, isHalved);
    const near = told(from, first);
    const begins = plus(a, near.off);
    const slides = {
      ...(limb.friction === undefined ? {} : { friction: limb.friction }),
      ...(limb.isAside === true ? { isAside: true } : {}),
    };
    /** From one place to another: a capsule along the line between them. */
    const bar = (at: V, radius: number, end: V, radius2: number): ClothCollider => {
      const way = less(end, at);
      const length = lengthOf(...way);
      const z: V = length > 0 ? [way[0] / length, way[1] / length, way[2] / length] : [0, 0, 1];
      const x = unit(cross(Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], z));
      const frame = framed(inverseBind, on, x, cross(z, x), z, at);
      return { joint: on, radius, radius2, length, frame, ...slides };
    };
    if (isBall) {
      const thick = (at: V, radius: number): number =>
        over === undefined
          ? radius * BALL
          : under(over, at, [0, 0, 0], radius * BALL, radius * BALL, BALL_KEEPS);
      if (across !== undefined) {
        const other = boneOf(across.from, across.to);
        const whose = [across.from, ...(across.with ?? [])];
        const [found] = measured(mesh, whose, other.a, other.line, other.long, false);
        const beside = told(across.from, found);
        const end = plus(other.a, beside.off);
        return [bar(begins, thick(begins, near.radius), end, thick(end, beside.radius))];
      }
      const { frame } = bar(begins, 0, plus(begins, line), 0);
      return [{ joint: on, radius: thick(begins, near.radius), frame, ...slides }];
    }
    const far = last ?? near;
    const ends = plus(plus(a, line), last === undefined ? near.off : far.off);
    if (!isHalved) {
      const way = less(ends, begins);
      const radius =
        over === undefined
          ? near.radius
          : under(over, begins, way, near.radius, far.radius, LIMB_KEEPS);
      return [bar(begins, radius, ends, far.radius)];
    }
    const waist = middle ?? {
      off: half(plus(near.off, far.off)),
      radius: (near.radius + far.radius) / 2,
    };
    const there = plus(plus(a, half(line)), waist.off);
    const radius =
      over === undefined
        ? near.radius
        : under(over, begins, less(there, begins), near.radius, waist.radius, LIMB_KEEPS);
    const from2 = over === undefined ? begins : inward(over, begins, there, radius, waist.radius);
    return [bar(from2, radius, there, waist.radius), bar(there, waist.radius, ends, far.radius)];
  });
}

/**
 * So much of its measure a ball keeps at the least, and a limb where it begins. What is nearer to it than that is a dent in the garment, to be
 * pushed out; and a tight skirt over a thigh a quarter thinner than it was let the leg through as it went up.
 */
const BALL_KEEPS = 0.65;
const LIMB_KEEPS = 0.85;

/** How thick it is where it begins, for a limb that is `far` thick where it ends, with what is worn over it no nearer than its gap. */
function under(
  { positions, gap }: WornOver,
  a: V,
  line: V,
  near: number,
  far: number,
  keeps: number,
): number {
  const long2 = line[0] * line[0] + line[1] * line[1] + line[2] * line[2];
  let radius = near;
  for (let v = 0; v < positions.length; v += 3) {
    const o = less(
      [positions[v] as number, positions[v + 1] as number, positions[v + 2] as number],
      a,
    );
    const along = long2 === 0 ? 0 : (o[0] * line[0] + o[1] * line[1] + o[2] * line[2]) / long2;
    const t = Math.max(0, along);
    /* Beyond its middle it is as thick as it was measured. */
    if (t > 0.5) continue;
    const off = lengthOf(o[0] - line[0] * t, o[1] - line[1] * t, o[2] - line[2] * t);
    radius = Math.min(radius, (off - gap - far * t) / (1 - t));
  }
  return Math.max(near * keeps, radius);
}

/** How far in a limb may begin, of how thick it is there; and in how many steps, since what it leaves on one side it may come near on another. */
const INWARD = 0.4;
const STEPS = 12;
/** So much of its thickness it is left out of what is worn: a few millimetres nobody sees in a coat's hips. Level with it altogether, twice as much of a leg came through that coat in a kick. */
const LEFT_OUT = 0.07;

/** Where a limb begins that is `near` thick there and `far` at `to`, for what is worn over its first half to be no nearer than its gap. */
function inward({ positions, gap }: WornOver, a: V, to: V, near: number, far: number): V {
  let begins = a;
  for (let step = 0; step < STEPS; step += 1) {
    const line = less(to, begins);
    const long2 = dot(line, line);
    let most = 1e-4;
    let way: V = [0, 0, 0];
    for (let v = 0; v < positions.length; v += 3) {
      const o = less(
        [positions[v] as number, positions[v + 1] as number, positions[v + 2] as number],
        begins,
      );
      const t = Math.max(0, long2 === 0 ? 0 : dot(o, line) / long2);
      if (t > 0.5) continue;
      const off: V = [o[0] - line[0] * t, o[1] - line[1] * t, o[2] - line[2] * t];
      const length = lengthOf(...off);
      const lack = (near * (1 - t) + far * t + gap - near * LEFT_OUT - length) / (1 - t);
      if (lack <= most || length === 0) continue;
      most = lack;
      way = [off[0] / length, off[1] / length, off[2] / length];
    }
    if (most <= 1e-4) break;
    /* Half of it at a time, so that it comes to rest between two sides and does not go from one to the other. */
    const next: V = [
      begins[0] - (way[0] * most) / 2,
      begins[1] - (way[1] * most) / 2,
      begins[2] - (way[2] * most) / 2,
    ];
    if (lengthOf(...less(next, a)) > near * INWARD) break;
    begins = next;
  }
  return begins;
}

/** The flesh of a bone at one place along it: how far its middle is from the bone, and how thick it is round that. */
interface Flesh {
  readonly off: V;
  readonly radius: number;
}

/** The flesh toward a bone's beginning, in its middle where that is asked for, and toward its end. */
function measured(
  { positions, joints, weights }: LimbMesh,
  holds: readonly number[],
  a: V,
  line: V,
  long: number,
  isHalved: boolean,
): [Flesh | undefined, Flesh | undefined, Flesh | undefined] {
  const near: V[] = [];
  const middle: V[] = [];
  const far: V[] = [];
  if (long === 0) return [undefined, undefined, undefined];
  const begins = isHalved ? 0.25 : 0.4;
  for (let v = 0; v < positions.length / 3; v += 1) {
    let much = 0;
    for (let q = 0; q < 4; q += 1)
      if (holds.includes(joints[v * 4 + q] as number)) much += weights[v * 4 + q] as number;
    if (much < 0.5) continue;
    const o = less(
      [positions[v * 3] as number, positions[v * 3 + 1] as number, positions[v * 3 + 2] as number],
      a,
    );
    const t = (o[0] * line[0] + o[1] * line[1] + o[2] * line[2]) / (long * long);
    const off: V = [o[0] - line[0] * t, o[1] - line[1] * t, o[2] - line[2] * t];
    if (t > 0.02 && t < begins) near.push(off);
    else if (t > 0.35 && t < 0.65) middle.push(off);
    if (t > 0.7 && t < 1) far.push(off);
  }
  const u = unit(cross(Math.abs(line[1]) > 0.9 * long ? [1, 0, 0] : [0, 1, 0], line));
  const v = unit(cross(line, u));
  return [flesh(near, u, v), flesh(middle, u, v), flesh(far, u, v)];
}

/** The middle of some points round a bone, both ways across it and but for the farthest twentieth, and how thick they are round it. */
function flesh(all: readonly V[], u: V, v: V): Flesh | undefined {
  if (all.length < FEWEST) return undefined;
  const middle = (way: V): number => {
    const sorted = all.map((one) => dot(one, way)).sort((m, n) => m - n);
    const out = Math.floor(sorted.length * (1 - KEPT));
    return ((sorted[out] as number) + (sorted[sorted.length - 1 - out] as number)) / 2;
  };
  const [x, y] = [middle(u), middle(v)];
  const off: V = [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y];
  const far = all.map((one) => lengthOf(...less(one, off))).sort((m, n) => m - n);
  return { off, radius: far[Math.floor(far.length * KEPT)] as number };
}

/** Three ways and a place of the body as it was modelled, as a joint has them. */
function framed(inverseBind: Float32Array, joint: number, x: V, y: V, z: V, at: V): Float32Array {
  const m = (c: number, r: number): number => inverseBind[joint * 16 + c * 4 + r] as number;
  const out = new Float32Array(16);
  [x, y, z, at].forEach((v, c) => {
    for (let r = 0; r < 3; r += 1)
      out[c * 4 + r] = m(0, r) * v[0] + m(1, r) * v[1] + m(2, r) * v[2] + (c === 3 ? m(3, r) : 0);
  });
  out[15] = 1;
  return out;
}
