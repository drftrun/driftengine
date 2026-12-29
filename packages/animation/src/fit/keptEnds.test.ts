import type { AnimationClip } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { PARTS, at, far, of, seenAt, standing } from '../alive/fixture.ts';
import type { V } from '../alive/fixture.ts';
import { REST, bent, body, clipOf } from './fixture.ts';
import { fitClip } from './fitClip.ts';
import { sampled } from './search.ts';

const HERE = at(0, 0, 0);
const seen = (clip: AnimationClip, seconds: number, name: string): V =>
  seenAt(sampled(clip, seconds, REST), HERE, name);
const turnsAt = (clip: AnimationClip, seconds: number): number[] => [
  ...sampled(clip, seconds, REST).rotation,
];
/** Somebody who swings both arms ahead once and back: in hips as broad as these both hands are in them as it begins and as it ends. */
const swings = (more: Partial<AnimationClip> = {}): AnimationClip =>
  clipOf(
    1,
    (t) => {
      const pose = standing();
      const ahead = Math.sin(Math.PI * t);
      for (const [side, s] of [
        ['left', 1],
        ['right', -1],
      ] as const) {
        bent(pose, `${side}UpperArm`, [1, 0, 0], -9 * ahead);
        bent(pose, `${side}UpperArm`, [0, 0, 1], -3 * s);
        bent(pose, `${side}Forearm`, [1, 0, 0], -6 * ahead);
      }
      return pose;
    },
    more,
  );

describe('a clip that goes over into others', () => {
  it('ITS FIRST AND ITS LAST PICTURE ARE AS THEY WERE, to the last bit, and all of it between is mended', () => {
    const { touch } = body({ hips: 0.29 });
    const clip = swings();
    const fitting = { person: PARTS, rest: REST };
    const all = fitClip(clip, touch, fitting);
    const kept = fitClip(clip, touch, { ...fitting, ends: 0.12 });
    for (const t of [0, 1]) {
      expect(far(seen(clip, t, 'leftHand'), seen(all.clip, t, 'leftHand'))).toBeGreaterThan(0.02);
      expect(turnsAt(kept.clip, t)).toEqual(turnsAt(clip, t));
    }
    /* What is left is what the ends have in them, and it is said that it is there. */
    expect(all.after).toBeLessThan(0.009);
    expect(kept.after).toBeCloseTo(kept.before, 3);
    expect(Math.min(kept.when, 1 - kept.when)).toBeLessThan(0.05);
    /* An eighth of a second on it is out as far as it is without, and never further on the way: in steps no longer than twice what one speed takes. */
    const out = (one: AnimationClip, t: number): number =>
      far(seen(one, t, 'leftHand'), seen(clip, t, 'leftHand'));
    const [whole, less] = [all.clip, kept.clip].map((one) =>
      Array.from({ length: 61 }, (_, f) => out(one, f / 60)),
    ) as [number[], number[]];
    less.forEach((x, f) => {
      expect(x).toBeLessThan((whole[f] as number) + 0.001);
      if (f >= 8 && f <= 52) expect(x).toBeGreaterThan((whole[f] as number) - 0.001);
      if (f > 0)
        expect(Math.abs(x - (less[f - 1] as number))).toBeLessThan(
          (2 * Math.max(...whole)) / (0.12 * 60),
        );
    });
  });

  it('EVEN WHERE A PALM IS LAID FLAT AFTER IT, which knows of no ends', () => {
    const { touch } = body({ hips: 0.2 });
    const clip = clipOf(
      0.3,
      () => {
        const pose = standing();
        bent(pose, 'leftUpperArm', [0, 0, 1], 22);
        bent(pose, 'leftForearm', [1, 0, 0], -20);
        return pose;
      },
      { rests: [{ joint: of('leftHand'), on: [of('hips'), of('leftThigh')], from: 0, to: 0.3 }] },
    );
    /* Hardly looked for, so that it is the laying that brings the hand there. */
    const fitting = { person: PARTS, rest: REST, ends: 0.08, rounds: 1 };
    const { clip: fitted } = fitClip(clip, touch, fitting);
    for (const t of [0, 0.3]) expect(turnsAt(fitted, t)).toEqual(turnsAt(clip, t));
    expect(far(seen(clip, 0.15, 'leftHand'), seen(fitted, 0.15, 'leftHand'))).toBeGreaterThan(0.03);
  });
});
