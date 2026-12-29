/**
 * What a game says of its own head, so that faces can be made out of it: the skin, some places on it by name, and what else is in it.
 *
 * Everything about a face is worked out in the head's own measure: along the line of the eyes, up the face and ahead of it, with the distance between the
 * outer corners of the eyes as one. So a head may be built in metres or in centimetres, look along any axis and stand anywhere.
 */
import type { MeshData } from '@driftengine/drft';

export type Place = readonly [x: number, y: number, z: number];
/** A place on the head: the number of a point of its skin, or where it is. */
export type FaceMark = number | Place;
/** The same on their own left and on their own right. */
export type MarkPair = readonly [left: FaceMark, right: FaceMark];
/** A shape of the skin, by the name or the number it has among its targets. */
export type FaceTarget = string | number;

/** Where what is on the head. A few millimetres do not matter, but left and right do: they are theirs, and not those of who looks at them. */
export interface FaceMarks {
  readonly eyeOuter: MarkPair;
  readonly eyeInner: MarkPair;
  /** Between the eyes, where the nose is lowest; its tip; and as far out as its wings go. */
  readonly noseRoot: FaceMark;
  readonly noseTip: FaceMark;
  readonly noseWings: MarkPair;
  /** The middle of the mouth, where the two lips meet, and its corners. */
  readonly lips: FaceMark;
  readonly mouthCorners: MarkPair;
  readonly chin: FaceMark;
  readonly jawCorners: MarkPair;
  readonly cheekbones: MarkPair;
  /** The middle of each eyebrow. */
  readonly brows: MarkPair;
  readonly ears: MarkPair;
  readonly crown: FaceMark;
  /** From here down nobody differs, so that every head fits the same body. The lowest point of the skin where nothing is said. */
  readonly neck?: FaceMark;
}

/** An eyeball as large as it really is: 12 millimetres from its middle, for a grown person. */
export interface FaceEye {
  readonly middle: Place;
  readonly radius: number;
  /** The mesh it is drawn with, where that is elsewhere or not as large: its middle and how large it is from there. */
  readonly drawn?: { readonly middle: Place; readonly radius: number };
  /** The points of the skin that are the edge of its lids. Found where the skin has an opening there, which most heads have. */
  readonly rim?: ArrayLike<number>;
}

/** One head. Only the skin and the marks have to be there. */
export interface FaceHead {
  readonly skin: MeshData;
  readonly marks: FaceMarks;
  /** Their left one and their right one. */
  readonly eyes?: readonly [FaceEye, FaceEye];
  /** Points on the front of the teeth, three numbers each: what no lip may come nearer to. */
  readonly teeth?: ArrayLike<number>;
  /** The shape that shuts both eyes, or one for each. */
  readonly blink?: FaceTarget | readonly [left: FaceTarget, right: FaceTarget];
  /** The shape that opens the mouth, by which it is known which point belongs to which lip. */
  readonly jaw?: FaceTarget;
  /** Shapes that are a mood: a frown, a smile. No way people differ may have any of them in it, or somebody wears it at rest. */
  readonly moods?: readonly FaceTarget[];
}

/** Every mark by name in the head's own measure, with a pair as two. */
export interface OwnMarks {
  readonly eyeOuter: readonly [Place, Place];
  readonly eyeInner: readonly [Place, Place];
  readonly noseRoot: Place;
  readonly noseTip: Place;
  readonly noseWings: readonly [Place, Place];
  readonly lips: Place;
  readonly mouthCorners: readonly [Place, Place];
  readonly chin: Place;
  readonly jawCorners: readonly [Place, Place];
  readonly cheekbones: readonly [Place, Place];
  readonly brows: readonly [Place, Place];
  readonly ears: readonly [Place, Place];
  readonly crown: Place;
  readonly neck: Place;
}

const SINGLE = ['noseRoot', 'noseTip', 'lips', 'chin', 'crown'] as const;
const PAIRS = [
  'eyeOuter',
  'eyeInner',
  'noseWings',
  'mouthCorners',
  'jawCorners',
  'cheekbones',
  'brows',
  'ears',
] as const;

/** The head's own measure: where it is counted from, its three ways, and how long one is. */
export class FaceFrame {
  readonly middle: Place;
  /** To their left, up and ahead, each one long. */
  readonly ways: readonly [Place, Place, Place];
  /** From one outer corner of the eyes to the other. */
  readonly wide: number;
  readonly marks: OwnMarks;

  constructor({ skin, marks }: Pick<FaceHead, 'skin' | 'marks'>) {
    const where = (mark: FaceMark): Place => {
      if (typeof mark !== 'number') return mark;
      if (!(mark >= 0 && mark * 3 + 2 < skin.positions.length))
        throw new Error(
          `Faces: a mark names point ${mark}, and the skin has ${skin.positions.length / 3}`,
        );
      return placeAt(skin.positions, mark);
    };
    const mid = (pair: MarkPair): Place => between(where(pair[0]), where(pair[1]));
    const eyes = between(mid(marks.eyeOuter), mid(marks.eyeInner));
    const across = less(where(marks.eyeOuter[0]), where(marks.eyeOuter[1]));
    this.wide = Math.hypot(...across);
    if (!(this.wide > 0)) throw new Error('Faces: both outer corners of the eyes are in one place');
    this.middle = eyes;
    const left = unit(across);
    const up = less(mid(marks.brows), mid(marks.mouthCorners));
    const along = dot(up, left);
    const rises = unit([up[0] - left[0] * along, up[1] - left[1] * along, up[2] - left[2] * along]);
    this.ways = [left, rises, cross(left, rises)];
    const own = (mark: FaceMark): Place => this.toOwn(where(mark));
    const neck = marks.neck === undefined ? this.lowest(skin.positions) : own(marks.neck);
    this.marks = {
      ...(Object.fromEntries(SINGLE.map((name) => [name, own(marks[name])])) as Pick<
        OwnMarks,
        (typeof SINGLE)[number]
      >),
      ...(Object.fromEntries(PAIRS.map((name) => [name, marks[name].map(own)])) as unknown as Pick<
        OwnMarks,
        (typeof PAIRS)[number]
      >),
      neck,
    };
    const { noseTip, crown, chin } = this.marks;
    if (noseTip[2] < 0)
      throw new Error(
        'Faces: the nose is behind the eyes; left and right are theirs, as they look ahead',
      );
    if (crown[1] < 0 || chin[1] > 0)
      throw new Error('Faces: the crown has to be over the eyes and the chin under them');
  }

  toOwn([x, y, z]: Place): Place {
    const [a, b, c] = this.ways;
    const d: Place = [x - this.middle[0], y - this.middle[1], z - this.middle[2]];
    return [dot(d, a) / this.wide, dot(d, b) / this.wide, dot(d, c) / this.wide];
  }

  /** A way in the head's own measure as one in the mesh's. */
  outward([x, y, z]: Place): Place {
    const [a, b, c] = this.ways;
    const to = (k: 0 | 1 | 2): number => (a[k] * x + b[k] * y + c[k] * z) * this.wide;
    return [to(0), to(1), to(2)];
  }

  private lowest(at: ArrayLike<number>): Place {
    let low: Place = [0, 0, 0];
    for (let v = 0; v * 3 < at.length; v += 1) {
      const own = this.toOwn(placeAt(at, v));
      if (own[1] < low[1]) low = own;
    }
    return low;
  }
}

/** The number of a shape that was said by its name or its number. */
export function targetOf(skin: MeshData, target: FaceTarget): number {
  const { morphNames = [], morphTargetCount = 0, morphArcs = [] } = skin;
  const which = typeof target === 'number' ? target : morphNames.indexOf(target);
  if (!(which >= 0 && which < morphTargetCount - morphArcs.length))
    throw new Error(
      `Faces: the skin has no shape ${JSON.stringify(target)}; it has ${morphNames.join(', ') || 'none with a name'}`,
    );
  return which;
}

export const placeAt = (at: ArrayLike<number>, v: number): Place => [
  at[v * 3] as number,
  at[v * 3 + 1] as number,
  at[v * 3 + 2] as number,
];
export const less = (a: Place, b: Place): Place => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Place, b: Place): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Place, b: Place): Place => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const between = (a: Place, b: Place, t = 0.5): Place => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export function unit(a: Place): Place {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
}
/** None at nought, all at one, and level at both. */
export function eased(t: number): number {
  const s = Math.max(0, Math.min(1, t));
  return s * s * (3 - 2 * s);
}
/** Three numbers from three equations, by their determinants. */
export function solve3(A: ArrayLike<number>, b: ArrayLike<number>): Place {
  const row = (i: number): Place => placeAt(A, i);
  const each = [cross(row(1), row(2)), cross(row(2), row(0)), cross(row(0), row(1))] as const;
  const whole = dot(row(0), each[0]);
  const at = (k: 0 | 1 | 2): number =>
    each.reduce((sum, one, i) => sum + one[k] * (b[i] as number), 0) / whole;
  return [at(0), at(1), at(2)];
}
