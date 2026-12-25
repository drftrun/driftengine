import { describe, expect, it } from 'vitest';

import { Skeleton } from '../skeleton.ts';
import type { Pose } from '../pose.ts';
import { BodyTouch } from './bodyTouch.ts';
import { ARM, BIND, JOINTS, LIMITS, SOLID, at, posed } from './fixture.ts';
import type { Name } from './fixture.ts';

/** Somebody made of boxes, both of whose hands can be laid on something. */
function two() {
  const skeleton = new Skeleton(JOINTS, BIND);
  const other = {
    root: 'otherArm',
    mid: 'otherForearm',
    tip: 'otherHand',
    pole: [0, 0, -1],
    palm: [1, 0, 0],
  };
  const touch = new BodyTouch(skeleton, SOLID, { arm: ARM, other }, { limits: LIMITS });
  const place = (name: Name): [number, number, number] => {
    const o = at(name) * 16 + 12;
    return [...skeleton.world.slice(o, o + 3)] as [number, number, number];
  };
  const cross = (first: 'arm' | 'other', pose: Pose, weight = 1, dt = 1 / 60): void => {
    const on = { arm: ['otherForearm', 'otherArm'], other: ['forearm', 'upperArm'] };
    const last = first === 'arm' ? 'other' : 'arm';
    touch.rest(first, { on: on[first], weight });
    touch.rest(last, { on: on[last], weight });
    touch.settle(pose, dt);
  };
  return { skeleton, touch, place, cross };
}
/** Both arms out ahead with their forearms in front of the chest, so far folded. */
const ahead = (up: number, fold: number): Pose =>
  posed({
    upperArm: [[-1, 0, 0], up],
    forearm: [[-1, 0, 0], fold],
    otherArm: [[-1, 0, 0], up],
    otherForearm: [[-1, 0, 0], fold],
  });
/** The front of the chest of somebody made of boxes. */
const FRONT = 0.12;

describe('arms that are crossed', () => {
  it('LIE ON THE CHEST, the wrist of the one that is said last over the other, and each hand is in behind the other arm', () => {
    for (const first of ['arm', 'other'] as const) {
      const { place, cross } = two();
      cross(first, ahead(50, 60));
      const [mine, its] = [place('hand'), place('otherHand')];
      const [top, below] = first === 'other' ? [mine, its] : [its, mine];
      expect(top[1] - below[1], 'over the other').toBeGreaterThan(0.015);
      for (const [wrist, elbow, side] of [
        [mine, place('forearm'), 1],
        [its, place('otherForearm'), -1],
      ] as const) {
        expect(wrist[2] - FRONT, 'on the chest, and not in the air before it').toBeLessThan(0.05);
        expect(wrist[2] - FRONT, 'nor in it').toBeGreaterThan(-0.005);
        expect(Math.abs(wrist[0]), 'about the middle').toBeLessThan(0.09);
        expect(elbow[0] * side, 'its elbow at its own side').toBeGreaterThan(0.12);
        expect(elbow[1], 'and down').toBeLessThan(1.36);
      }
      /* Two fingers a hand, whose last joints are on the far side of the middle and no farther out than the arm they are behind. */
      const end = place('fore2');
      expect(end[0]).toBeLessThan(-0.1);
      const [from, to] = [place('otherArm'), place('otherForearm')];
      const t = (end[1] - from[1]) / (to[1] - from[1]);
      /* Boxes: a chest as flat as a board leaves no room behind an arm, which is 4 cm thick from its middle. */
      expect(end[2], 'and no farther out than that arm').toBeLessThan(
        from[2] + (to[2] - from[2]) * t + 0.045,
      );
    }
  });

  it('ARE THE SAME EVERY TIME, wherever they come from', () => {
    const found = [ahead(50, 60), ahead(85, 20), posed({})].map((from) => {
      const { place, cross } = two();
      for (let f = 0; f < 30; f += 1) {
        const pose = posed({});
        pose.rotation.set(from.rotation);
        cross('other', pose, Math.min(1, f / 15));
      }
      return [
        ...place('forearm'),
        ...place('hand'),
        ...place('otherForearm'),
        ...place('otherHand'),
      ];
    });
    for (const one of found.slice(1))
      one.forEach((x, i) => expect(x).toBeCloseTo(found[0]?.[i] as number, 5));
  });

  it('come and go without a leap, and one that is left alone goes on from where it lay', () => {
    const { touch, place, cross } = two();
    let was: number[] | null = null;
    let most = 0;
    for (let f = 0; f < 150; f += 1) {
      const pose = ahead(50, 60);
      if (f < 60) cross('other', pose, Math.min(1, f / 15));
      else {
        /* The other one has gone, and it is told to rest on that arm as before. */
        if (f < 110) touch.rest('arm', { on: ['otherForearm', 'otherArm'] });
        touch.settle(pose, 1 / 60);
      }
      const now = place('hand');
      if (was !== null)
        most = Math.max(most, Math.hypot(...now.map((x, c) => x - (was?.[c] as number))));
      was = now;
    }
    /* Two or three metres a second is a hand that is brought somewhere. One that leaps is at ten and more. */
    expect(most * 60).toBeLessThan(3);
    expect(touch.isLaid).toBe(false);
  });

  it('IS SAID OF TWO THAT REST ON EACH OTHER and of no other: a hand on an arm that hangs is laid on that with its palm', () => {
    const { touch } = two();
    const rests = (from: number) => [
      { joint: at('hand'), on: [at('otherArm')], from: 0, to: 1 },
      { joint: at('otherHand'), on: [at('upperArm')], from, to: 2 },
    ];
    const clip = (from: number) => ({
      name: 'folds',
      durationSec: 2,
      tracks: [],
      rests: rests(from),
    });
    expect(touch.areCrossed(clip(0), 'arm', 0.5)).toBe(true);
    expect(touch.areCrossed(clip(0), 'other', 0.5)).toBe(true);
    expect(touch.areCrossed(clip(1.5), 'arm', 0.5), 'one of them alone').toBe(false);
  });
});
