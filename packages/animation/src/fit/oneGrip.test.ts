import type { AnimationClip, ClipRest } from '@driftengine/drft';
import { expect, test } from 'vitest';

import { PARTS, of, standing } from '../alive/fixture.ts';
import { REST, bent, body, clipOf } from './fixture.ts';
import { fitClip } from './fitClip.ts';
import { oneGrip } from './oneGrip.ts';
import { sampled } from './search.ts';

const X: [number, number, number] = [1, 0, 0];
const Z: [number, number, number] = [0, 0, 1];
const { touch } = body({ belly: 0.16 });
const hand = of('leftHand');
/** Two seconds of a left hand that is before their belly, and from `goes` on at their head where that is asked. */
const held = (rests: readonly Omit<ClipRest, 'joint'>[], goes = Infinity): AnimationClip =>
  clipOf(
    2,
    (t) => {
      const pose = standing();
      const up = Math.max(0, Math.min(1, (t - goes) * 4));
      bent(pose, 'leftUpperArm', X, 5 - 95 * up);
      bent(pose, 'leftForearm', X, -85 - 45 * up);
      bent(pose, 'leftForearm', Z, -50 + 30 * up);
      return pose;
    },
    { rests: rests.map((one) => ({ joint: hand, ...one })) },
  );
const spans = (clip: AnimationClip): readonly unknown[] =>
  oneGrip(clip, touch, { person: PARTS, rest: REST }).map(({ on, from, to }) => [on, from, to]);
const [spine, hips, head] = ['spine', 'hips', 'head'].map(of) as [number, number, number];

test('A GRIP THAT IS TOLD IN PIECES IS ONE: on their belly, their hips and their belly again it lies in one place all the while', () => {
  const clip = held([
    { on: [spine], from: 0.1, to: 0.6 },
    { on: [hips], from: 0.65, to: 1 },
    { on: [spine], from: 1.05, to: 1.8 },
  ]);
  expect(spans(clip)).toEqual([[[spine, hips], 0.1, 1.8]]);
});

test('IT DOES NOT LET GO FOR A MOMENT ON SOMETHING ELSE, which it was never near', () => {
  const clip = held([
    { on: [spine], from: 0.1, to: 0.8 },
    { on: [head], from: 0.85, to: 0.95 },
    { on: [spine], from: 1, to: 1.8 },
  ]);
  expect(spans(clip)).toEqual([[[spine], 0.1, 1.8]]);
});

test('and one that goes from one to the other goes: a hand that is brought to the head, or that let go for a while', () => {
  const goes = held(
    [
      { on: [spine], from: 0.1, to: 0.8 },
      { on: [head], from: 1.1, to: 1.9 },
    ],
    0.8,
  );
  expect(spans(goes)).toEqual([
    [[spine], 0.1, 0.8],
    [[head], 1.1, 1.9],
  ]);
  const twice = held([
    { on: [spine], from: 0.1, to: 0.6 },
    { on: [hips], from: 1.2, to: 1.8 },
  ]);
  expect(spans(twice)).toEqual([
    [[spine], 0.1, 0.6],
    [[hips], 1.2, 1.8],
  ]);
});

test('fitClip LAYS A GRIP IN ONE PLACE: a hand told as on the belly, the hips and the belly again goes less about it than laid piece by piece, and stays as told where that is asked', () => {
  const clip = held([
    { on: [spine], from: 0.1, to: 0.6 },
    { on: [hips], from: 0.65, to: 1.2 },
    { on: [spine], from: 1.25, to: 1.8 },
  ]);
  const goes = (isOneGrip?: boolean): { rests: number; far: number } => {
    const { clip: fitted } = fitClip(clip, touch, {
      person: PARTS,
      rest: REST,
      rounds: 4,
      rate: 12,
      ...(isOneGrip === undefined ? {} : { isOneGrip }),
    });
    const at: number[][] = [];
    for (let t = 0.4; t <= 1.5; t += 0.05) {
      touch.skeleton.applyPose(sampled(fitted, t, REST));
      at.push([0, 1, 2].map((c) => touch.skeleton.world[hand * 16 + 12 + c] as number));
    }
    const first = at[0] as number[];
    return {
      rests: (fitted.rests ?? []).length,
      far: Math.max(...at.map((one) => Math.hypot(...one.map((x, c) => x - (first[c] as number))))),
    };
  };
  const [one, pieces] = [goes(), goes(false)];
  expect([one.rests, pieces.rests]).toEqual([1, 3]);
  /* Two centimetres is a body that breathes under it. */
  expect(one.far).toBeLessThan(0.02);
  expect(pieces.far).toBeGreaterThan(2 * one.far);
});
