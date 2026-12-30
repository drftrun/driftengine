import { createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { playGait, steepnessOf } from './gait.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, ordinaryRig } from './rig.ts';

const rig = ordinaryRig();
const make = () => createPlaced(createPose(JOINTS.length));
/** The farthest a number of one pose is from the same number of the other. */
const apart = (a: ReturnType<typeof make>, b: ReturnType<typeof make>): number => {
  let most = 0;
  for (let i = 0; i < a.pose.rotation.length; i += 1)
    most = Math.max(
      most,
      Math.abs((a.pose.rotation[i] as number) - (b.pose.rotation[i] as number)),
    );
  return most;
};

describe('a gait by how steep the ground is', () => {
  it('IS THE FLAT ONE ON A FLOOR AND THE ONE FOR STAIRS ON STAIRS, up and down', () => {
    const [mixed, alone] = [make(), make()];
    /* A quarter of a round of a walk of 1.06 seconds, and of a walk down of 0.68, which the round is told in and not in seconds. */
    playGait(rig, 'walk', 0.25, 0, mixed);
    playMotion(rig, 'walk', 0.265, alone);
    expect(apart(mixed, alone)).toBeLessThan(1e-6);
    playGait(rig, 'walk', 2.25, -0.5, mixed);
    playMotion(rig, 'walkDown', 0.17, alone);
    expect(apart(mixed, alone)).toBeLessThan(1e-5);
    playGait(rig, 'run', 0.25, 0.5, mixed);
    playMotion(rig, 'runUp', 0.115, alone);
    expect(apart(mixed, alone)).toBeLessThan(1e-5);
  });

  it('SAYS HOW FAR A ROUND GOES, so that a foot goes over the ground as fast as the ground goes', () => {
    const out = make();
    /* The walk goes 1.42 metres a second for 1.06 of them; the one down a stair 0.96, two steps of 0.48; the run up 1.68, two of 0.84. */
    expect(playGait(rig, 'walk', 0, 0, out)).toBeCloseTo(1.5052, 6);
    expect(playGait(rig, 'walk', 0, -0.5, out)).toBeCloseTo(0.96, 6);
    expect(playGait(rig, 'run', 0, 0.5, out)).toBeCloseTo(1.68, 6);
  });

  it('COMES IN BY AND BY, and not at all on a ramp for a wheelchair', () => {
    expect([steepnessOf(1 / 12), steepnessOf(-1 / 12)]).toEqual([0, 0]);
    expect([steepnessOf(0.5), steepnessOf(-0.5)]).toEqual([1, 1]);
    let was = 0;
    for (let slope = 0; slope <= 0.6; slope += 0.01) {
      const now = steepnessOf(slope);
      expect(now).toBeGreaterThanOrEqual(was);
      expect(now - was).toBeLessThan(0.08);
      was = now;
    }
  });
});
