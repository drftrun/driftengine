import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { JOINTS, PARTS, at, far, of, seenAt } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { checkTouch } from '../touch/checkTouch.ts';
import { carryCollars } from './carryCollars.ts';
import { LANDS, REST, body, lands } from './fixture.ts';
import { fitClip } from './fitClip.ts';
import { sampled } from './search.ts';

const HERE = at(0, 0, 0);
const ELBOW = of('leftForearm');
const seen = (clip: AnimationClip, seconds: number, name: string): V =>
  seenAt(sampled(clip, seconds, REST), HERE, name);
/** Every picture there is from one second to another, and halfway to the next. */
const moments = (from: number, to: number): number[] =>
  Array.from({ length: Math.round((to - from) * 120) + 1 }, (_, f) => from + f / 120);
const offBy = (a: AnimationClip, b: AnimationClip, name: string): number =>
  Math.max(...moments(LANDS.from, LANDS.to).map((t) => far(seen(a, t, name), seen(b, t, name))));
/** How far something is at most from halfway between where it is one picture before and one after, in metres. */
const jerks = (clip: AnimationClip, name: string): number => {
  let most = 0;
  for (let f = 1; f < clip.durationSec * 60; f += 1) {
    const [p, q, r] = [f - 1, f, f + 1].map((k) => seen(clip, k / 60, name)) as [V, V, V];
    most = Math.max(most, Math.hypot(...q.map((x, c) => x - ((p[c] ?? 0) + (r[c] ?? 0)) / 2)));
  }
  return most;
};

describe('places a clip is to keep on a body it was not made on', () => {
  it('A HAND THAT LANDS IS WHERE THE MOVEMENT HAS IT, to a millimetre, and its elbow makes the room', () => {
    const { touch, limits } = body({ chest: [0.2, 0.19] });
    const clip = lands(60, 60);
    const fitting = { person: PARTS, rest: REST, limits };
    /* Left to itself the hand is what gives. */
    expect(offBy(clip, fitClip(clip, touch, fitting).clip, 'leftHand')).toBeGreaterThan(0.04);
    const kept = fitClip(clip, touch, { ...fitting, keeps: [{ joint: 'leftHand', ...LANDS }] });
    expect(offBy(clip, kept.clip, 'leftHand')).toBeLessThan(0.001);
    expect(kept.held[0]?.off).toBeLessThan(0.0002);
    expect(offBy(clip, kept.clip, 'leftForearm')).toBeGreaterThan(0.02);
    expect(kept.after).toBeLessThan(kept.before - 0.008);
    /* No elbow bends a way it does not for it, and nothing is thrown on the way there or back. */
    const past = (one: AnimationClip): number =>
      Math.max(
        ...moments(0, clip.durationSec).map((t) =>
          limits.pastOf(ELBOW, sampled(one, t, REST).rotation, ELBOW * 4),
        ),
      );
    expect(past(kept.clip)).toBeLessThan(past(clip) + 1.5);
    for (const name of ['leftForearm', 'leftHand', 'leftUpperArm'])
      expect(jerks(kept.clip, name) - jerks(clip, name)).toBeLessThan(0.002);
  });

  it('SAYS WHAT IS STILL IN THE BODY where the place itself is, and when', () => {
    const { touch, limits } = body({ chest: [0.2, 0.19] });
    const clip = lands(60, 85);
    const {
      clip: fitted,
      held,
      after,
      when,
    } = fitClip(clip, touch, {
      person: PARTS,
      rest: REST,
      limits,
      keeps: [{ joint: 'leftHand', ...LANDS }],
    });
    expect(offBy(clip, fitted, 'leftHand')).toBeLessThan(0.001);
    expect(held).toHaveLength(1);
    const [hand] = held;
    expect(hand?.name).toBe('leftHand');
    expect(hand?.inside).toBeGreaterThan(0.015);
    expect(after).toBeGreaterThanOrEqual(hand?.inside ?? Infinity);
    expect(when).toBeGreaterThan(LANDS.from - 0.1);
    expect(when).toBeLessThan(LANDS.to + 0.1);
    /* As whoever looks a clip over by other means finds it, past the finger's breadth it is allowed. */
    const deepest = Math.max(
      ...checkTouch(fitted, touch, { rest: REST, deep: 0.002, frames: 1 }).map((one) =>
        one.kind === 'inside' ? one.past / 1000 : 0,
      ),
    );
    expect(Math.abs(deepest - (hand?.inside ?? 0))).toBeLessThan(0.012);
  });

  it('TWO JOINTS OF ONE ARM ARE KEPT AT ONCE: a hand does not turn round the wrist that is held', () => {
    const { touch, limits } = body({ chest: [0.2, 0.19] });
    const clip = lands(60, 60);
    const { clip: fitted, held } = fitClip(clip, touch, {
      person: PARTS,
      rest: REST,
      limits,
      keeps: ['leftHand', 'leftFingers'].map((joint) => ({ joint, ...LANDS })),
    });
    for (const name of ['leftHand', 'leftFingers'])
      expect(offBy(clip, fitted, name)).toBeLessThan(0.001);
    expect(held.map(({ name }) => name)).toEqual(['leftHand', 'leftFingers']);
  });

  it('ONLY FOR AS LONG AS IT IS SAID: before and after, the hand makes way as it would have', () => {
    const { touch, limits } = body({ chest: [0.2, 0.15] });
    const clip = lands(35, 55);
    const fitting = { person: PARTS, rest: REST, limits };
    const short = { from: 0.6, to: 0.64 };
    const { clip: fitted } = fitClip(clip, touch, {
      ...fitting,
      keeps: [{ joint: 'leftHand', ...short }],
    });
    for (const t of moments(short.from, short.to))
      expect(far(seen(clip, t, 'leftHand'), seen(fitted, t, 'leftHand'))).toBeLessThan(0.001);
    expect(far(seen(clip, 0.42, 'leftHand'), seen(fitted, 0.42, 'leftHand'))).toBeGreaterThan(0.01);
  });

  it('COUNTS FROM THE MOVEMENT AS IT CAME, where its collar bones were carried up and the hand with them', () => {
    const { touch, limits } = body({ chest: [0.2, 0.15] });
    const clip = lands(60, 60);
    const carried = carryCollars(clip, JOINTS, { person: PARTS, rest: REST });
    expect(offBy(clip, carried, 'leftHand')).toBeGreaterThan(0.01);
    const { clip: fitted } = fitClip(carried, touch, {
      person: PARTS,
      rest: REST,
      limits,
      keeps: [{ joint: 'leftHand', ...LANDS }],
      original: clip,
    });
    expect(offBy(clip, fitted, 'leftHand')).toBeLessThan(0.001);
    /* The other arm is as it was carried, and the shoulder of this one has not gone back for it. */
    expect(seen(fitted, 0.6, 'rightHand')).toEqual(seen(carried, 0.6, 'rightHand'));
    expect(
      seen(fitted, 0.6, 'leftUpperArm')[2] - seen(clip, 0.6, 'leftUpperArm')[2],
    ).toBeGreaterThan(0.005);
  });
});
