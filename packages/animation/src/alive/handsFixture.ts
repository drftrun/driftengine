/** The person of `fixture`, with four fingers and a thumb on both hands, and a card's pinch in each. */
import type { Joint } from '@driftengine/drft';

import { createPose } from '../pose.ts';
import { personHands } from '../touch/personHands.ts';
import { JOINTS, PARTS, standing } from './fixture.ts';
import type { V } from './fixture.ts';
import { pinchOn } from './pinch.ts';

const DIGITS = [
  ['Index', [0, -0.1, 0.03]],
  ['Middle', [0, -0.1, 0.01]],
  ['Ring', [0, -0.1, -0.01]],
  ['Pinky', [0, -0.09, -0.03]],
] as const;
const built: (readonly [string, number, V])[] = [];
const REST0 = standing();
JOINTS.forEach(({ name, parent }, j) => {
  if (name.endsWith('Fingers')) return;
  const up = parent < 0 ? -1 : built.findIndex(([one]) => one === JOINTS[parent]?.name);
  built.push([name, up, Array.from(REST0.translation.subarray(j * 3, j * 3 + 3)) as V]);
});
for (const side of ['left', 'right'] as const) {
  const s = side === 'left' ? 1 : -1;
  const hand = built.findIndex(([name]) => name === `${side}Hand`);
  const row = (name: string, steps: readonly V[]): void =>
    steps.forEach((step, k) =>
      built.push([`${side}${name}${k + 1}`, k === 0 ? hand : built.length - 1, step]),
    );
  for (const [name, at] of DIGITS) row(name, [[...at] as V, [0, -0.042, 0], [0, -0.026, 0]]);
  row('Thumb', [
    [-0.003 * s, -0.034, 0.018],
    [-0.018 * s, -0.036, 0.035],
    [-0.006 * s, -0.028, 0.019],
  ]);
}
export const joints: Joint[] = built.map(([name, parent]) => ({ name, parent }));
export const rest = createPose(joints.length);
built.forEach(([, , at], j) => rest.translation.set(at, j * 3));
export const at = (name: string): number => joints.findIndex((one) => one.name === name);
const hands = personHands(joints, rest, PARTS);
export const pinches = {
  left: pinchOn(joints, rest, {
    hand: hands.left.tip,
    palm: hands.left.palm!,
    fingers: hands.left.fingers!,
  }),
  right: pinchOn(joints, rest, {
    hand: hands.right.tip,
    palm: hands.right.palm!,
    fingers: hands.right.fingers!,
  }),
};
