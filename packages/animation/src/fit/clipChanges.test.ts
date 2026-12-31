import type { AnimationClip } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { apart, copy, standing } from '../alive/fixture.ts';
import type { Q, V } from '../alive/fixture.ts';
import { sampleHeld } from '../clip.ts';
import { clipChanges, clipWithChanges } from './clipChanges.ts';
import { bent, clipOf } from './fixture.ts';

const REST = standing();
const X: V = [1, 0, 0];
const Z: V = [0, 0, 1];
const walks = (more: (t: number, pose: ReturnType<typeof standing>) => void): AnimationClip =>
  clipOf(1.63, (t) => {
    const pose = standing();
    bent(pose, 'leftThigh', X, 30 * Math.sin(t * 6));
    bent(pose, 'leftForearm', X, -60 + 20 * Math.cos(t * 5));
    more(t, pose);
    return pose;
  });
const given = walks(() => {});
const bump = (t: number, from: number, to: number): number =>
  t <= from || t >= to ? 0 : Math.sin(((t - from) / (to - from)) * Math.PI) ** 2;
const fitted = walks((t, pose) => {
  bent(pose, 'leftUpperArm', Z, 25 * bump(t, 0.3, 1.2));
  bent(pose, 'rightShin', X, 8 * bump(t, 0.9, 1.1));
  pose.translation[0]! += 0.12 * bump(t, 0.2, 1.4);
});

it('A MOVEMENT COMES BACK FROM WHAT IS OTHERWISE IN IT, within what was asked, and that is a few hundred numbers', () => {
  const changes = clipChanges(given, fitted, REST);
  /* An arm, a shin and where they are, and nothing of the thirty other joints. */
  expect(changes[2]).toBe(3);
  expect(changes.length).toBeLessThan(260);
  const back = clipWithChanges(given, changes, REST, 'fitted');
  expect(back.name).toBe('fitted');
  for (let t = 0; t < 1.6; t += 1 / 60) {
    const [a, b] = [copy(REST), copy(REST)];
    sampleHeld(fitted, t, a);
    sampleHeld(back, t, b);
    for (let j = 0; j < a.rotation.length / 4; j += 1) {
      const turn = (pose: typeof a): Q => Array.from(pose.rotation.subarray(j * 4, j * 4 + 4)) as Q;
      expect(apart(turn(a), turn(b)), `joint ${j} at ${t.toFixed(2)}`).toBeLessThan(0.56);
      for (let c = 0; c < 3; c += 1)
        expect(Math.abs(a.translation[j * 3 + c]! - b.translation[j * 3 + c]!)).toBeLessThan(
          0.0012,
        );
    }
  }
});

it('NOTHING IS OTHERWISE IN A MOVEMENT THAT IS THE SAME, and what does not belong to it is refused', () => {
  expect([...clipChanges(given, given, REST)]).toEqual([60, 98, 0]);
  const changes = clipChanges(given, fitted, REST);
  const short = clipOf(1, () => standing());
  expect(() => clipWithChanges(short, changes, REST)).toThrow(/has 61 pictures.*of 98/);
  expect(() => clipChanges(given, short, REST)).toThrow(/98 pictures/);
});
