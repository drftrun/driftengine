import { describe, expect, it } from 'vitest';

import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import type { Pose } from '../pose.ts';
import { JOINTS, PARTS, apart, at, copy, far, seenAt, standing, turnOf } from './fixture.ts';
import type { V } from './fixture.ts';
import { Stoop } from './stoop.ts';

const HERE = at(0, 0, 0);
const limits = new JointLimits(
  [...JOINTS],
  standing(),
  personLimits([...JOINTS], standing(), PARTS),
);
const ARM =
  far(seenAt(standing(), HERE, 'leftUpperArm'), seenAt(standing(), HERE, 'leftForearm')) +
  far(seenAt(standing(), HERE, 'leftForearm'), seenAt(standing(), HERE, 'leftHand'));
const goes = (place: V, much = 1): { pose: Pose; down: number } => {
  const pose = standing();
  const down = new Stoop([...JOINTS], PARTS, standing()).step(pose, 'left', place, much, limits);
  return { pose, down };
};

describe('somebody who goes down for something', () => {
  it('HAS ITS SHOULDER AS NEAR WHAT LIES ON THE GROUND AS AN ARM AND A TRUNK THAT LEANS MAKE GOOD, on feet that stay, its pelvis nearly upright and the small of its back bent', () => {
    for (const place of [
      [0.2, 0.05, 0.35],
      [0.05, 0.12, 0.3],
      [0.35, 0.05, 0.1],
    ] as V[]) {
      const { pose, down } = goes(place);
      expect(down).toBeGreaterThan(0.5);
      expect(far(seenAt(pose, HERE, 'leftUpperArm'), place)).toBeLessThan(ARM * 0.9 + 0.21);
      for (const foot of ['leftToe', 'rightToe'])
        expect(far(seenAt(pose, HERE, foot), seenAt(standing(), HERE, foot)), foot).toBeLessThan(
          0.003,
        );
      expect(apart(turnOf(pose, 'hips'), turnOf(standing(), 'hips'))).toBeLessThan(12);
      const [small, chest] = ['spine', 'chest'].map((one) =>
        apart(turnOf(pose, one), turnOf(standing(), one)),
      ) as [number, number];
      expect(small).toBeGreaterThan(chest * 1.5);
      expect(small + chest).toBeGreaterThan(20);
      /* Over their feet, and not behind them. */
      expect(seenAt(pose, HERE, 'hips')[2]).toBeGreaterThan(-0.22);
      expect(seenAt(pose, HERE, 'head')[2]).toBeGreaterThan(0.1);
      limits.apply(copy(pose));
      expect(Math.max(...limits.past)).toBeLessThan(4);
      expect(seenAt(pose, HERE, 'leftShin')[2], 'knees ahead').toBeGreaterThan(0.1);
    }
  });

  it('GOES NO FARTHER THAN IT HAS TO, and not at all for what an arm has anyway', () => {
    const [table, stool, floor] = (
      [
        [0.2, 0.85, 0.3],
        [0.2, 0.45, 0.3],
        [0.2, 0.05, 0.3],
      ] as V[]
    ).map((place) => goes(place));
    expect(table!.down).toBe(0);
    expect(Array.from(table!.pose.rotation)).toEqual(Array.from(standing().rotation));
    expect(stool!.down).toBeGreaterThan(0.05);
    expect(floor!.down).toBeGreaterThan(stool!.down + 0.2);
    expect(goes([0.2, 0.05, 3]).down, 'nor for what is far away').toBe(0);
  });

  it('comes by and by: as much of it as is asked, and never a leap between two of those', () => {
    let was: V | null = null;
    for (let k = 0; k <= 60; k += 1) {
      const { pose } = goes([0.2, 0.05, 0.3], k / 60);
      const now = seenAt(pose, HERE, 'leftShin');
      if (was !== null) expect(far(now, was), `${k}`).toBeLessThan(0.05);
      was = now;
    }
  });
});
