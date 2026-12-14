/**
 * Where a body takes hold of things: each hand, the top of the head, the back and the belt.
 *
 * **Said once, of the body as it was built**, as a place and three ways at right angles that go wherever their joint goes.
 * So a lamp stays in a hand through every motion, ours or a clip out of somebody's file, and whatever tool made the body.
 *
 * In a hand +z goes on from the forearm, the way a barrel points, and +y goes out on the side of the thumb, the way a
 * blade does. Both hands are built with the thumb forward, whether the arms were out or down. On the head, the back and
 * the belt the ways are the body's own: +y up and +z ahead. What it gives up is the fingers: the hand closes, and does
 * not shape itself to what it holds.
 */
import { indexOf } from './rig.ts';
import type { JointName, Rig } from './rig.ts';
import { back, by, cross, inverted, less, unit } from './retarget.ts';
import type { Human } from './retarget.ts';

type V = [number, number, number];

export const PLACES = ['right-hand', 'left-hand', 'head', 'back', 'belt'] as const;
export type PlaceName = (typeof PLACES)[number];

/** A joint, and the place that goes with it, in the space the body was built in. */
export interface Grip {
  readonly joint: number;
  readonly built: Float32Array;
}
export type Grips = Readonly<Record<PlaceName, Grip>>;

const frameOf = (x: V, y: V, z: V, at: V): Float32Array =>
  Float32Array.of(...x, 0, ...y, 0, ...z, 0, ...at, 1);

function made(
  size: number,
  top: number,
  place: (name: JointName) => V,
  joint: (name: JointName) => number,
  put: (x: V, y: V, z: V, at: V) => Float32Array,
): Grips {
  const on = (name: JointName, off: V): Grip => {
    const [x, y, z] = place(name);
    return {
      joint: joint(name),
      built: put(
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [x + off[0] * size, y + off[1] * size, z + off[2] * size],
      ),
    };
  };
  const hand = (side: 'left' | 'right'): Grip => {
    const wrist = place(`${side}Hand`);
    const along = unit(less(wrist, place(`${side}LowerArm`)));
    /* The thumb is ahead of the arm, or above one that was built reaching ahead. */
    const ahead: V = Math.abs(along[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
    const aside = unit(cross(ahead, along));
    const thumb = cross(along, aside);
    const palm = side === 'right' ? 0.012 : -0.012;
    const at = wrist.map(
      (one, k) => one + ((along[k] as number) * 0.05 + (aside[k] as number) * palm) * size,
    ) as V;
    return { joint: joint(`${side}Hand`), built: put(aside, thumb, along, at) };
  };
  const head = place('head');
  return {
    'right-hand': hand('right'),
    'left-hand': hand('left'),
    head: {
      joint: joint('head'),
      built: put([1, 0, 0], [0, 1, 0], [0, 0, 1], [head[0], top, head[2]]),
    },
    back: on('chest', [0, 0.05, -0.085]),
    belt: on('hips', [0.092, 0.02, 0.01]),
  };
}

/** Where a made person takes hold of things. */
export const gripsOfRig = (rig: Rig): Grips =>
  made(
    rig.unit,
    rig.proportions.height,
    (name) => [...(rig.at[indexOf(name)] as readonly number[])] as V,
    indexOf,
    frameOf,
  );

/** The same for a body somebody brought, whichever way its file had it lie. */
export function gripsOfHuman(human: Human, inverseBind: ArrayLike<number>): Grips {
  const { named, frame, origin, rig } = human;
  /* What their skeleton has no joint for hangs from the nearest above it that it has. */
  const joint = (name: JointName): number => {
    const known = [name, 'spine', 'hips'] as const;
    return known.map((one) => named.theirs[indexOf(one)] as number).find((one) => one !== -1) ?? 0;
  };
  const place = (name: JointName): V => {
    const own = named.theirs[indexOf(name)] as number;
    if (own === -1) return [...(rig.at[indexOf(name)] as readonly number[])] as V;
    const m = inverted(inverseBind, own * 16);
    return by(frame, less([m[12] as number, m[13] as number, m[14] as number], origin));
  };
  const there = back(frame);
  return made(rig.unit, rig.proportions.height, place, joint, (x, y, z, at) => {
    const [a, b, c, d] = [by(there, x), by(there, y), by(there, z), by(there, at)];
    return frameOf(a, b, c, [d[0] + origin[0], d[1] + origin[1], d[2] + origin[2]]);
  });
}

/** A joint by its name, for a body that is nobody's: its own place and ways, as its file has them. */
export function gripOfJoint(
  joints: readonly { readonly name: string }[],
  inverseBind: ArrayLike<number>,
  name: string,
): Grip | null {
  const said = name.trim().toLowerCase();
  const joint = joints.findIndex((one) => one.name.toLowerCase() === said);
  if (said === '' || joint === -1) return null;
  return { joint, built: Float32Array.from(inverted(inverseBind, joint * 16)) };
}

export const placeNamed = (name: string): PlaceName | null =>
  (PLACES as readonly string[]).includes(name) ? (name as PlaceName) : null;
