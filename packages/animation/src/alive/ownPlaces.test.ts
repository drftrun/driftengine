import { expect, test } from 'vitest';

import type { Pose } from '../pose.ts';
import { FRAME, JOINTS, PARTS, at, far, of, seenAt, standing } from './fixture.ts';
import type { V } from './fixture.ts';
import { ankle, ball, bendLeg, legOf } from './legBend.ts';
import { places, standIn } from './standing.ts';
import { SteadyFeet } from './steadyFeet.ts';

const LEGS = [legOf(JOINTS, PARTS.left), legOf(JOINTS, PARTS.right)] as const;
/** On one knee, so much of the way: the left foot so far ahead of where it stands, the right one as far behind, both flat, and the hips forty-two centimetres lower. */
const kneels = (much: number, ahead: number, behind: number): Pose => {
  const pose = standing();
  standIn(JOINTS, pose);
  const were = LEGS.map(({ toe, foot }) =>
    [toe, foot].map((j) => [0, 1, 2].map((c) => places[j * 3 + c]!)),
  );
  const h = of('hips') * 3 + 1;
  pose.translation[h] = (pose.translation[h] as number) - 0.42 * much;
  standIn(JOINTS, pose);
  LEGS.forEach((leg, i) => {
    const [b, a] = were[i] as [number[], number[]];
    const by = (i === 0 ? ahead : -behind) * much;
    ball.set([b[0]!, b[1]!, b[2]! + by]);
    ankle.set([a[0]!, a[1]!, a[2]! + by]);
    bendLeg(leg, pose, 0);
  });
  return pose;
};

/** They stand, and over half a second are on one knee. Where each foot is in the end from where that has it, how many pictures both are off the ground, and how far one that stands goes at the most in a picture. */
function goesDown(ownPlaces: number, ahead: number, behind: number) {
  const feet = new SteadyFeet([...JOINTS], PARTS, standing());
  const m = at(0, 0, 0);
  const seen: [V, V][] = [];
  const u = (k: number): number => {
    const t = Math.min(1, Math.max(0, (k - 10) / 30));
    return t * t * (3 - 2 * t);
  };
  for (let k = 0; k < 110; k += 1) {
    /* As a movement begins: all of the one before is left at first, and the new one has its feet where they are to be from then on. */
    const left = k < 10 ? 0 : 1 - u(k);
    const pose = kneels(u(k), ahead, behind);
    const told = k < 10 || left <= 0 ? null : kneels(1, ahead, behind);
    if (k === 10) feet.begin();
    feet.step(pose, m, FRAME, { on: true, left, told, ownPlaces: ownPlaces * u(k) });
    seen.push([seenAt(pose, m, 'leftToe'), seenAt(pose, m, 'rightToe')]);
  }
  const wants = kneels(1, ahead, behind);
  const low = seenAt(standing(), m, 'leftToe')[1];
  return {
    off: [0, 1].map((i) =>
      far(seen.at(-1)![i]!, seenAt(wants, m, i === 0 ? 'leftToe' : 'rightToe')),
    ),
    hops: seen.filter(([l, r]) => Math.min(l[1], r[1]) > low + 0.008).length,
    slides: Math.max(
      ...seen.slice(1).flatMap((now, k) =>
        ([0, 1] as const).map((i) => {
          const was = seen[k]![i];
          const isDown = Math.max(was[1], now[i][1]) < low + 0.002;
          return isDown ? Math.hypot(now[i][0] - was[0], now[i][2] - was[2]) : 0;
        }),
      ),
    ),
  };
}

test('FEET GO WHERE A POSE HAS THEM THAT SAYS SO, by a small step each, where whoever only stands is let by a hand’s breadth', () => {
  /* Nine centimetres either way is within what anybody who stands is let by. */
  const stays = goesDown(0, 0.09, 0.09);
  expect(Math.max(...stays.off)).toBeGreaterThan(0.05);
  for (const [ahead, behind] of [
    [0.09, 0.09],
    [0.17, 0.21],
  ] as const) {
    const { off, hops, slides } = goesDown(1, ahead, behind);
    expect(Math.max(...off), `${ahead}`).toBeLessThan(0.026);
    /* One picture is the one foot coming down as the other goes. */
    expect(hops, `${ahead}`).toBeLessThan(3);
    expect(slides, `${ahead}`).toBeLessThan(0.004);
  }
});
