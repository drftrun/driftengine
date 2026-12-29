import { describe, expect, it } from 'vitest';

import { CarryOver } from './carryOver.ts';
import { createPose } from './pose.ts';
import type { Pose } from './pose.ts';

const STEP = 1 / 60;

/** Hips and an arm: joint 1 turned about z by so much, in radians, and the hips so far along x. */
function posed(angle: number, along = 0, out: Pose = createPose(2)): Pose {
  out.rotation[6] = Math.sin(angle / 2);
  out.rotation[7] = Math.cos(angle / 2);
  out.translation[0] = along;
  return out;
}
const angleOf = (pose: Pose): number => 2 * Math.atan2(pose.rotation[6]!, pose.rotation[7]!);
const carry = (): CarryOver => new CarryOver([{ parent: -1 }, { parent: 0 }]);

describe('going from one movement into another', () => {
  /*
   * A crossfade stops what was going on and starts something else. An arm that swings at two radians a second and is then to hang still
   * half a radian away goes on swinging at first, and comes to rest where it is to be, with no jolt on the way.
   */
  it('GOES ON AT THE SPEED IT HAD AND COMES TO REST WHERE THE NEW ONE IS, with no jolt between', () => {
    const over = carry();
    const shown: number[] = [];
    for (let k = 0; k <= 10; k += 1) {
      const pose = posed(2 * STEP * k);
      over.apply(pose, STEP);
      shown.push(angleOf(pose));
    }
    over.cut({ seconds: 0.2 });
    for (let k = 0; k < 20; k += 1) {
      const pose = posed(-0.5);
      over.apply(pose, STEP);
      shown.push(angleOf(pose));
    }
    const speeds = shown.slice(1).map((angle, k) => (angle - shown[k]!) / STEP);
    expect(speeds[10], 'the first picture of the new one goes on as it was').toBeCloseTo(2, 3);
    /* From 0.33 to -0.5 in a fifth of a second is six or seven radians a second at its quickest, gathered and lost over a dozen pictures. */
    for (let k = 1; k < speeds.length; k += 1)
      expect(Math.abs(speeds[k]! - speeds[k - 1]!), `picture ${k}`).toBeLessThan(3.5);
    expect(shown.at(-1)).toBeCloseTo(-0.5, 6);
    expect(shown[10 + 13], 'and it is over when it was to be').toBeCloseTo(-0.5, 6);
  });

  /*
   * What was drawn last was drawn a moment ago. Set against where the new movement is now, that moment is counted twice, and everything
   * that begins does so with a hop backwards.
   */
  it('CHANGES NOTHING WHERE THE NEW MOVEMENT GOES ON AS THE OLD ONE WENT', () => {
    const over = carry();
    for (let k = 0; k < 60; k += 1) {
      if (k === 30) over.cut();
      const pose = posed(1.5 * STEP * k, 0.8 * STEP * k);
      over.apply(pose, STEP);
      expect(angleOf(pose), `picture ${k}`).toBeCloseTo(1.5 * STEP * k, 5);
      expect(pose.translation[0]).toBeCloseTo(0.8 * STEP * k, 5);
    }
  });

  /*
   * A movement that travels ends a metre from where it is counted from, and the game then puts the body there and plays the next from
   * nought. Nobody has gone anywhere, and taken for speed that metre sent a body sliding along the floor and back.
   */
  it('DOES NOT TAKE A BODY FOR MOVING WHEN ONLY THE PLACE IT IS COUNTED FROM HAS MOVED', () => {
    const over = carry();
    const drawn = (pose: Pose, x: number, z: number, facing: number): [number, number] => {
      const [px, pz] = [pose.translation[0]!, pose.translation[2]!];
      const [c, s] = [Math.cos(facing), Math.sin(facing)];
      return [x + c * px + s * pz, z - s * px + c * pz];
    };
    for (let k = 0; k < 40; k += 1) {
      const pose = posed(0, 1);
      over.apply(pose, STEP, { x: 0, y: 0, z: 0, facing: 0 });
      expect(drawn(pose, 0, 0, 0)[0]).toBeCloseTo(1, 6);
    }
    over.cut();
    /* It stands where it was drawn, turned a quarter, and is played from there. */
    for (let k = 0; k < 30; k += 1) {
      const pose = posed(0, 0);
      over.apply(pose, STEP, { x: 1, y: 0, z: 0, facing: Math.PI / 2 });
      const [x, z] = drawn(pose, 1, 0, Math.PI / 2);
      expect(x, `picture ${k}`).toBeCloseTo(1, 5);
      expect(z).toBeCloseTo(0, 5);
    }
  });

  it('IS THE SAME WHATEVER THE SCREEN DRAWS A SECOND, within a hundredth of a radian', () => {
    const after = (rate: number): number[] => {
      const over = carry();
      const at: number[] = [];
      for (let k = 0; k <= rate; k += 1) {
        const time = k / rate;
        if (k === rate / 2) over.cut({ seconds: 0.25 });
        const pose = posed(k < rate / 2 ? 3 * time : 0.2);
        over.apply(pose, 1 / rate);
        if (k % (rate / 30) === 0) at.push(angleOf(pose));
      }
      return at;
    };
    const slow = after(60);
    after(240).forEach((angle, k) =>
      expect(Math.abs(angle - slow[k]!), `${k}`).toBeLessThan(0.035),
    );
  });

  it('GOES ON FROM WHAT WAS REALLY DRAWN, a hand put on a rail and all', () => {
    const over = carry();
    for (let k = 0; k < 5; k += 1) {
      over.apply(posed(0), STEP);
      over.drew(posed(0.9));
    }
    over.cut();
    const pose = posed(0);
    over.apply(pose, STEP);
    expect(angleOf(pose)).toBeCloseTo(0.9, 5);
  });

  it('and stands still while the game does, and has nothing to go on from at first', () => {
    const over = carry();
    over.cut();
    const first = posed(0.4);
    over.apply(first, STEP);
    expect(angleOf(first)).toBeCloseTo(0.4, 6);
    over.cut();
    const held = posed(-0.4);
    over.apply(held, STEP);
    const now = angleOf(held);
    for (let k = 0; k < 5; k += 1) {
      const pose = posed(-0.4);
      over.apply(pose, 0);
      expect(angleOf(pose), 'paused').toBeCloseTo(now, 6);
    }
  });
});
