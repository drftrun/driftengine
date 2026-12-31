import { expect, it } from 'vitest';
import { PersonBody } from '../personBody.ts';
import { Skeleton } from '../skeleton.ts';
import { FigureWatch } from './figureWatch.ts';
import { FRAME, JOINTS, PARTS, at, copy, seenAt, standing } from './fixture.ts';
import type { V } from './fixture.ts';
import { OwnPace } from './ownPace.ts';

/** Half a turn by the game's rules in a fifth of a second, a second in. */
const yaw = (f: number): number => Math.PI * Math.max(0, Math.min(1, (f * FRAME - 1) / 0.2));

const seen = (turns?: number) => {
  const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
  const one = new PersonBody(skeleton, {
    person: PARTS,
    rest: standing(),
    ...(turns === undefined ? {} : { turns }),
  });
  const watch = new FigureWatch(JOINTS, PARTS, standing());
  const faces: number[] = [];
  for (let f = 0; f < 150; f += 1) {
    const m = at(1, 2, yaw(f));
    one.pose.translation.set(standing().translation);
    one.pose.rotation.set(standing().rotation);
    one.show(m, FRAME, { stands: true });
    watch.see(one.shown, m, FRAME, { stands: true });
    /* Which way their shoulders are seen to look. */
    const [l, r] = ['leftUpperArm', 'rightUpperArm'].map((name) => seenAt(one.shown, m, name)) as [
      V,
      V,
    ];
    faces.push(Math.atan2(-(l[2] - r[2]), l[0] - r[0]));
  }
  return { found: watch.causes().map(({ says }) => says), faces, last: copy(one.shown) };
};

it('WHOM THE GAME TURNS HALF ROUND IN A FIFTH OF A SECOND IS DRAWN TURNING AS A PERSON DOES, with nothing nobody does on the way', () => {
  const [plain, paced] = [seen(), seen(540)];
  expect(plain.found.length).toBeGreaterThan(0);
  expect(paced.found).toEqual([]);
  const step = (faces: readonly number[]): number =>
    Math.max(
      ...faces.slice(1).map((x, i) => {
        const by = Math.abs(x - faces[i]!);
        return Math.min(by, Math.PI * 2 - by);
      }),
    );
  expect(step(plain.faces) * 60 * (180 / Math.PI)).toBeGreaterThan(800);
  expect(step(paced.faces) * 60 * (180 / Math.PI)).toBeLessThan(620);
  /* They set out at once, and are round before half a second is over. */
  expect(Math.abs(paced.faces[66]!)).toBeGreaterThan(0.15);
  for (const { faces } of [plain, paced])
    expect(Math.abs(faces[92]!)).toBeGreaterThan(Math.PI - 0.05);
});

it('SLOWER THAN THAT NOBODY IS HELD BACK, and whoever is put somewhere faces where they are put', () => {
  const one = new OwnPace(JOINTS, 540);
  const out = new Float32Array(16);
  for (let f = 0; f < 60; f += 1) {
    const m = at(0, 0, f * 0.1);
    one.step(m, FRAME, out);
    expect(one.behind).toBe(0);
    expect([...out]).toEqual([...new Float32Array(m)]);
  }
  one.step(at(0, 0, 6 + 2), FRAME, out);
  expect(Math.abs(one.behind)).toBeGreaterThan(1.5);
  one.forget();
  one.step(at(0, 0, 0), FRAME, out);
  expect(one.behind).toBe(0);
  expect(() => new OwnPace(JOINTS, 0)).toThrow(/turns 0/);
});
