/**
 * How thick somebody is, for a body that falls: what holds each part of them off the ground, and a skull, which is no bone of the skeleton's.
 *
 * Told from the joints alone and never from the skin, because a ragdoll is a part of the run, and the run is the same for everybody whatever
 * they have loaded to look at. Measured on the engine's real people, from behind and from the side: `lying.test.ts` holds them to it. What it
 * gives up is a heavy build, whose skin is two or three centimetres farther out than this.
 */
import { limbColliders } from '@driftengine/physics';
import type { ClothCollider, RagdollOptions } from '@driftengine/physics';
import { JOINTS, PARENT, indexOf } from './rig.ts';
import type { JointName, Rig } from './rig.ts';

/** By the joint a bone ends at, for a body as tall as one unit: from the hips to the spine it is as thick as somebody's hips are. */
const THICK: Partial<Record<JointName, number>> = {
  spine: 0.066,
  chest: 0.068,
  neck: 0.07,
  head: 0.032,
};
const LIMB: Readonly<Record<string, number>> = {
  Shoulder: 0.058,
  UpperArm: 0.046,
  LowerArm: 0.034,
  Hand: 0.023,
  Fingers: 0.018,
  UpperLeg: 0.066,
  LowerLeg: 0.05,
  Foot: 0.034,
  Toe: 0.02,
};
/** And how much farther to each side: somebody's trunk is half as wide again as it is deep. */
const WIDE: Partial<Record<JointName, number>> = { spine: 0.03, chest: 0.018, neck: 0.03 };
/** From where the head turns to the middle of the skull's top, up and ahead, and how thick a skull is. */
const SKULL = { up: 0.054, ahead: 0.02, radius: 0.058 };

const thickOf = (name: JointName): number =>
  THICK[name] ?? LIMB[name.replace(/^(left|right)/, '')] ?? 0;

/** What `ragdollFromBones` takes to build somebody as thick as they are. */
export function shapeOfDoll({
  unit,
  proportions,
}: Rig): Pick<RagdollOptions, 'radii' | 'sides' | 'tips'> {
  const head = unit * proportions.head;
  return {
    radii: JOINTS.map((name) => thickOf(name) * unit),
    sides: JOINTS.map((name) => {
      const wide = WIDE[name];
      return wide === undefined ? undefined : ([wide * unit, 0, 0] as const);
    }),
    tips: [
      {
        joint: indexOf('head'),
        at: [0, SKULL.up * head, SKULL.ahead * head],
        radius: SKULL.radius * head,
      },
    ],
  };
}

const NOBODY = { positions: new Float32Array(0), joints: [], weights: [] };
/** Somebody as what other people's clothes are kept out of: a bar along each of their bones, and two side by side where they are broad. */
export function barsOf({ unit, inverseBind }: Rig): readonly ClothCollider[] {
  return JOINTS.flatMap((name, to) => {
    const from = PARENT[to] as number;
    const radius = thickOf(name) * unit;
    if (from < 0 || radius === 0) return [];
    const bars = limbColliders(NOBODY, inverseBind, [{ from, to, radius }]);
    const wide = (WIDE[name] ?? 0) * unit;
    if (wide === 0) return bars;
    return [wide, -wide].flatMap((aside) =>
      bars.map((bar) => {
        const frame = Float32Array.from(bar.frame ?? []);
        frame[12] = (frame[12] as number) + aside;
        return { ...bar, frame };
      }),
    );
  });
}
