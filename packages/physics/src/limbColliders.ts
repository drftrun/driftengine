/**
 * What cloth is kept out of, as thick as somebody is in what they have on: capsules along their bones, measured by the mesh those bones move.
 *
 * A leg by itself is thinner than a leg in trousers, and the difference is where trousers show through a coat. Measured, it is right for
 * whoever it is and whatever they wear, and nobody has to say.
 *
 * **And where a limb begins no thicker than what is worn over it leaves room for**, where that is told: a thigh begins inside a hip, whose skin
 * is far out behind, and a capsule as thick as that is round. A coat was pushed 5 cm off its own hips by it before anybody moved.
 */
import { lengthOf } from './lengthOf.ts';
import type { ClothCollider } from './skinnedClothSetup.ts';

/** One of them: along a bone, or a ball at the beginning of it. */
export interface Limb {
  /** The joint it begins at, whose skin it is measured by, and the one it goes to. */
  readonly from: number;
  readonly to: number;
  /** The joint it rides, where that is not `from`: a seat stays on the hips when a leg goes up. */
  readonly on?: number;
  /** A ball at `from` instead: broader than it is deep, as a seat is, so a little less than it measures. */
  readonly isBall?: boolean;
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
type V = readonly [number, number, number];

/** Capsules along somebody's bones, and balls at them, as thick as their mesh is there: what cloth on them is kept out of. */
export function limbColliders(
  mesh: LimbMesh,
  inverseBind: Float32Array,
  limbs: readonly Limb[],
  over?: WornOver,
): ClothCollider[] {
  return limbs.flatMap((limb) => {
    const { from, to, on = from, isBall = false, isHalved = false } = limb;
    const a = placeOf(inverseBind, from);
    const line = less(placeOf(inverseBind, to), a);
    const long = lengthOf(...line);
    const [first, middle, last] = measured(mesh, from, a, line, long, isHalved);
    const near = first ?? limb.radius;
    if (near === undefined)
      throw new Error(
        `limb colliders: joint ${from} moves too little of the mesh to measure, and has no radius`,
      );
    const z: V = long > 0 ? [line[0] / long, line[1] / long, line[2] / long] : [0, 0, 1];
    const across: V = Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const x = unit(cross(across, z));
    const frame = framed(inverseBind, on, x, cross(z, x), z, a);
    const slides = {
      ...(limb.friction === undefined ? {} : { friction: limb.friction }),
      ...(limb.isAside === true ? { isAside: true } : {}),
    };
    if (isBall) {
      const ball = near * BALL;
      const radius = over === undefined ? ball : under(over, a, [0, 0, 0], ball, ball, BALL_KEEPS);
      return [{ joint: on, radius, frame, ...slides }];
    }
    const radius2 = last ?? near;
    if (!isHalved) {
      const radius = over === undefined ? near : under(over, a, line, near, radius2, LIMB_KEEPS);
      return [{ joint: on, radius, radius2, length: long, frame, ...slides }];
    }
    const half: V = [line[0] / 2, line[1] / 2, line[2] / 2];
    const waist = middle ?? (near + radius2) / 2;
    const radius = over === undefined ? near : under(over, a, half, near, waist, LIMB_KEEPS);
    const there: V = [a[0] + half[0], a[1] + half[1], a[2] + half[2]];
    const second = framed(inverseBind, on, x, cross(z, x), z, there);
    return [
      { joint: on, radius, radius2: waist, length: long / 2, frame, ...slides },
      { joint: on, radius: waist, radius2, length: long / 2, frame: second, ...slides },
    ];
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

/** How far from the bone its skin is: toward its beginning, in its middle where that is asked for, and toward its end. */
function measured(
  { positions, joints, weights }: LimbMesh,
  joint: number,
  a: V,
  line: V,
  long: number,
  isHalved: boolean,
): [number | undefined, number | undefined, number | undefined] {
  const near: number[] = [];
  const middle: number[] = [];
  const far: number[] = [];
  if (long === 0) return [undefined, undefined, undefined];
  const begins = isHalved ? 0.25 : 0.4;
  for (let v = 0; v < positions.length / 3; v += 1) {
    let much = 0;
    for (let q = 0; q < 4; q += 1)
      if (joints[v * 4 + q] === joint) much += weights[v * 4 + q] as number;
    if (much < 0.5) continue;
    const o = less(
      [positions[v * 3] as number, positions[v * 3 + 1] as number, positions[v * 3 + 2] as number],
      a,
    );
    const t = (o[0] * line[0] + o[1] * line[1] + o[2] * line[2]) / (long * long);
    const off = lengthOf(o[0] - line[0] * t, o[1] - line[1] * t, o[2] - line[2] * t);
    if (t > 0.02 && t < begins) near.push(off);
    else if (t > 0.35 && t < 0.65) middle.push(off);
    if (t > 0.7 && t < 1) far.push(off);
  }
  return [most(near), most(middle), most(far)];
}

function most(all: number[]): number | undefined {
  if (all.length < FEWEST) return undefined;
  all.sort((m, n) => m - n);
  return all[Math.floor(all.length * KEPT)];
}

const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const long = lengthOf(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Where a joint is on the body as it was modelled, which is what its inverse bind undoes: a turn and a place, and no other shape. */
function placeOf(inverseBind: Float32Array, joint: number): V {
  const m = (c: number, r: number): number => inverseBind[joint * 16 + c * 4 + r] as number;
  const back = (r: number): number => -(m(r, 0) * m(3, 0) + m(r, 1) * m(3, 1) + m(r, 2) * m(3, 2));
  return [back(0), back(1), back(2)];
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
