/**
 * A person's skeleton, told as which joint is which part: all this package knows about whoever it moves.
 *
 * A body is told as it was built, standing upright and facing ahead: x to its left, y up, z ahead, in metres. **A turn is
 * always from how it was built**, in the body's own space and not in the joint above it, so a joint that was left alone has
 * none and the same turn means the same thing on a short body and a tall one.
 *
 * What it takes for granted is a person. A body with a tail or four arms has joints it has never heard of, which go along
 * with the joint they hang from; a body with two joints in its shin is not one of these, and is brought to one first.
 */
import type { Girth } from './shape.ts';
import { girthOf } from './shape.ts';
import type { Q, V } from './turns.ts';
import { across, back, cross, framed, joined, long, minus, plus, unit, vec } from './turns.ts';

export const SIDES = ['L', 'R'] as const;
/** Their left or their right. */
export type Side = (typeof SIDES)[number];
const MIDDLE = ['hips', 'chest', 'neck', 'head'] as const;
const PAIRED = [
  'clavicle',
  'upperArm',
  'forearm',
  'hand',
  'knuckle',
  'thigh',
  'shin',
  'foot',
  'toe',
] as const;
export type Paired = (typeof PAIRED)[number];
/** A part of a person by name. `knuckle` is where the middle finger begins, and `toe` is the ball of a foot. */
export type Part = (typeof MIDDLE)[number] | `${Paired}.${Side}`;
/** Every part a person has, by name. */
export const PARTS: readonly Part[] = [
  ...MIDDLE,
  ...SIDES.flatMap((side) => PAIRED.map((one): Part => `${one}.${side}`)),
];

/** One joint of a skeleton. */
export interface PersonJoint {
  readonly name: string;
  /** The place in the list of the joint it hangs from, which comes before it, or -1. */
  readonly parent: number;
}

/** A person's skeleton with its parts known. Made by `personRig` and never by hand. */
export interface PersonRig {
  readonly joints: readonly PersonJoint[];
  /** Where each joint is in the body as it was built, three numbers a joint, its soles at nought. */
  readonly at: Float64Array;
  readonly part: Readonly<Record<Part, number>>;
  /** The joints between the hips and the chest, and how much of the way from the one's turn to the other's each has gone. */
  readonly spine: readonly (readonly [joint: number, share: number])[];
  /** What each joint is carried by where nothing says otherwise: the part it is, or the nearest above it that is one. */
  readonly carrier: Int32Array;
  /** The axes of each part's own segment in the body as it was built, by joint: x to a side, y back along it. */
  readonly axes: readonly (Q | null)[];
  /** Hip to ankle, which is what places are measured in from one body to another. */
  readonly leg: number;
  /** How thick they are and how far their knees fold: see `Girth`. */
  readonly girth: Girth;
}

const TILT = Math.PI / 180;
/** Which way a segment runs for each part, and what lies to its side, in a body standing as it was built. */
function axesOf(at: Float64Array, part: Readonly<Record<Part, number>>): Map<number, Q> {
  const p = (name: Part): V => vec(at, part[name] * 3);
  const out = new Map<number, Q>();
  const left: V = [1, 0, 0];
  const ahead: V = [0, 0, 1];
  /* Somebody standing leans a pelvis forward and a rib cage back, and what is recorded of people says so too. */
  out.set(part.hips, framed([0, Math.cos(11 * TILT), Math.sin(11 * TILT)], left));
  out.set(part.chest, framed([0, Math.cos(7 * TILT), -Math.sin(7 * TILT)], left));
  out.set(part.head, framed([0, 1, 0], left));
  for (const s of SIDES) {
    const upper = minus(p(`forearm.${s}`), p(`upperArm.${s}`));
    const fore = minus(p(`hand.${s}`), p(`forearm.${s}`));
    /* Where an arm was built straight, its elbow folds ahead. */
    const bent = cross(upper, fore);
    const hinge = long(bent) > 0.02 * long(upper) * long(fore) ? bent : cross(upper, ahead);
    out.set(part[`clavicle.${s}`], framed(minus(p(`upperArm.${s}`), p(`clavicle.${s}`)), ahead));
    out.set(part[`upperArm.${s}`], framed([-upper[0], -upper[1], -upper[2]], hinge));
    out.set(part[`forearm.${s}`], framed([-fore[0], -fore[1], -fore[2]], hinge));
    out.set(part[`hand.${s}`], framed(minus(p(`hand.${s}`), p(`knuckle.${s}`)), ahead));
    out.set(part[`thigh.${s}`], framed(minus(p(`thigh.${s}`), p(`shin.${s}`)), left));
    out.set(part[`shin.${s}`], framed(minus(p(`shin.${s}`), p(`foot.${s}`)), left));
    const flat = across(minus(p(`toe.${s}`), p(`foot.${s}`)), [0, 1, 0]);
    out.set(part[`foot.${s}`], framed(flat, cross([0, 1, 0], flat)));
  }
  return out;
}

/** What `personRig` makes a person from. */
export interface PersonMade {
  readonly joints: readonly PersonJoint[];
  /** Three numbers a joint. */
  readonly at: ArrayLike<number>;
  /** Which joint is which part, by its place in the list. Every part has to be there. */
  readonly part: Readonly<Record<Part, number>>;
  /** Another body's axes for a part, where one was built standing some other way than its segments say. */
  readonly axes?: Partial<Readonly<Record<Part, Q>>>;
  /** How thick this body is where it is not as an ordinary one is, in its own metres. The rest goes by its legs. */
  readonly girth?: Partial<Girth>;
}

/** A person from joints and what each of them is. Throws where a part is missing or the list is out of order. */
export function personRig({ joints, at, part, axes = {}, girth }: PersonMade): PersonRig {
  for (const name of PARTS) {
    const j = part[name];
    if (j === undefined || joints[j] === undefined)
      throw new Error(`personRig: no joint is the ${name}, and a person has one`);
  }
  joints.forEach((one, j) => {
    if (one.parent >= j)
      throw new Error(`personRig: ${one.name} comes before the joint it hangs from`);
  });
  const places = Float64Array.from(at);
  const spine: [number, number][] = [];
  const up: number[] = [];
  let above = (joints[part.chest] as PersonJoint).parent;
  while (above >= 0 && above !== part.hips) {
    up.unshift(above);
    above = (joints[above] as PersonJoint).parent;
  }
  const low = places[part.hips * 3 + 1] as number;
  const high = places[part.chest * 3 + 1] as number;
  /* A spine bends evenly, so a joint has gone as far as it is up; the lowest a little less, as it carries all of it. */
  for (const j of up)
    spine.push([j, ((places[j * 3 + 1] as number) - low) / Math.max(high - low, 1e-6)]);
  const parts = new Set<number>(Object.values(part));
  const carrier = Int32Array.from(joints, (_, j) => {
    let k = j;
    while (k >= 0 && !parts.has(k) && !up.includes(k)) k = (joints[k] as PersonJoint).parent;
    return k < 0 ? part.hips : k;
  });
  const found = axesOf(places, part);
  for (const name of PARTS) if (axes[name] !== undefined) found.set(part[name], axes[name] as Q);
  const p = (name: Part): V => vec(places, part[name] * 3);
  const leg = long(minus(p('thigh.L'), p('shin.L'))) + long(minus(p('shin.L'), p('foot.L')));
  return {
    joints,
    at: places,
    part,
    spine,
    carrier,
    axes: joints.map((_, j) => found.get(j) ?? null),
    leg,
    girth: { ...girthOf(leg), ...girth },
  };
}

/** How long the bone from one part to another is, in the body as it was built. */
export const spanOf = (rig: PersonRig, a: Part, b: Part): number =>
  long(minus(vec(rig.at, rig.part[b] * 3), vec(rig.at, rig.part[a] * 3)));

/** The turn that lays a part's own segment along these axes: `along` points back toward what it hangs from. */
export const laid = (rig: PersonRig, part: Part, along: V, aside: V): Q =>
  joined(framed(along, aside), back(rig.axes[rig.part[part]] as Q));

/** Where a joint is from the one it hangs from, in the body as it was built. */
export const offsetOf = (rig: PersonRig, j: number): V => {
  const { parent } = rig.joints[j] as PersonJoint;
  return parent < 0 ? vec(rig.at, j * 3) : minus(vec(rig.at, j * 3), vec(rig.at, parent * 3));
};

/** The middle of a body's two shoulders, or of anything else it has two of. */
export const middleOf = (a: V, b: V): V => plus(a, minus(b, a), 0.5);
export { unit };
