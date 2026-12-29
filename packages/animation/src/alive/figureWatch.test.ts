import { describe, expect, it } from 'vitest';

import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import type { Pose } from '../pose.ts';
import { FRAME, JOINTS, PARTS, about, at, of, standing, turned } from './fixture.ts';
import { FigureWatch } from './figureWatch.ts';
import type { FigureFound, WatchOptions } from './figureWatch.ts';

/** Everything that is found of so many pictures of somebody. */
function found(
  pictures: number,
  each: (k: number) => { pose?: Pose; m?: number[]; stands?: boolean; isCut?: boolean },
  options: WatchOptions = {},
  dt = FRAME,
): readonly FigureFound[] {
  const watch = new FigureWatch(JOINTS, PARTS, standing(), options);
  for (let k = 0; k < pictures; k += 1) {
    const { pose = standing(), m = at(0, 0, 0), stands = true, isCut = false } = each(k);
    watch.see(pose, m, dt, { stands, isCut });
  }
  return watch.found();
}
const kinds = (all: readonly FigureFound[]): string[] =>
  all.map(({ kind, name }) => `${kind} ${name}`);

describe('a figure that is watched as it is drawn', () => {
  it('HAS NOTHING SAID OF IT WHERE NOTHING IS WRONG: somebody who breathes, and walks with feet that stay', () => {
    expect(
      found(120, (k) => ({
        pose: turned(standing(), 'chest', about([1, 0, 0], 0.03 * Math.sin(k / 20))),
      })),
    ).toEqual([]);
    /* In the air they go as fast as they fall. */
    expect(found(60, (k) => ({ m: at(0, 4 * k * FRAME, 0, 1), stands: false }))).toEqual([]);
  });

  it('SAYS WHICH JOINT LEAPS, when and how far, and not where it is a cut', () => {
    const leaps = (k: number): Pose =>
      turned(standing(), 'leftUpperArm', about([1, 0, 0], k < 30 ? 0 : -1.2));
    const all = found(60, (k) => ({ pose: leaps(k) }));
    expect(kinds(all)).toContain('leaps leftHand');
    const hand = all.find(({ name }) => name === 'leftHand')!;
    expect(hand.seconds).toBeCloseTo(0.5, 2);
    expect(hand.much).toBeGreaterThan(400);
    expect(hand.says).toMatch(/leftHand.*0\.50 s/);
    expect(kinds(all).some((one) => one.includes('rightHand'))).toBe(false);
    expect(found(60, (k) => ({ pose: leaps(k), isCut: k === 30 }))).toEqual([]);
  });

  it('SAYS WHAT SHAKES FROM ONE PICTURE TO THE NEXT, and takes no quick movement for it', () => {
    const shakes = found(60, (k) => ({
      pose: turned(standing(), 'leftForearm', about([1, 0, 0], k % 2 === 0 ? 0.02 : -0.02)),
    }));
    expect(kinds(shakes)).toContain('shakes leftHand');
    expect(
      found(60, (k) => ({
        pose: turned(standing(), 'leftForearm', about([1, 0, 0], -0.4 + 0.4 * Math.cos(k / 4))),
      })),
    ).toEqual([]);
  });

  it('SAYS WHICH FOOT SLIDES WHILE IT STANDS, and which is in the ground or over it', () => {
    const skates = found(60, (k) => ({ m: at(0, 0.8 * k * FRAME, 0) }));
    expect(kinds(skates)).toEqual(expect.arrayContaining(['slides leftToe', 'slides rightToe']));
    expect(skates[0]!.much).toBeCloseTo(800, -1);
    expect(kinds(found(60, () => ({ m: at(0, 0, 0, -0.06) }), { ground: () => 0 }))).toEqual(
      expect.arrayContaining(['sinks leftToe']),
    );
    expect(kinds(found(60, () => ({ m: at(0, 0, 0, 0.08) }), { ground: () => 0 }))).toEqual([
      'floats feet',
    ]);
    /* By the ground as it is, where that is told. */
    const watch = new FigureWatch(JOINTS, PARTS, standing(), { ground: () => 0.5 });
    for (let k = 0; k < 60; k += 1)
      watch.see(standing(), at(0, 0, 0, 0.5), FRAME, { stands: true });
    expect(watch.found()).toEqual([]);
  });

  it('SAYS WHICH JOINT IS PAST WHERE IT GOES, by its limits, and what is not a number', () => {
    const limits = new JointLimits(JOINTS, standing(), personLimits(JOINTS, standing(), PARTS));
    const past = found(
      10,
      () => ({ pose: turned(standing(), 'leftShin', about([1, 0, 0], -0.8)) }),
      { limits },
    );
    expect(kinds(past)).toContain('past leftShin');
    /* Two pictures of it are a blur. */
    expect(
      found(
        40,
        (k) => ({
          pose: turned(standing(), 'leftToe', about([1, 0, 0], k === 9 || k === 10 ? 1.2 : 0)),
        }),
        { limits, lets: { leaps: 999, shakes: 999, jerks: 999 } },
      ),
    ).toEqual([]);
    const none = standing();
    none.rotation[of('head') * 4] = Number.NaN;
    expect(kinds(found(3, () => ({ pose: none })))).toContain('lost head');
  });

  it('SAYS WHICH KNEE SPINS IN ONE PICTURE, though no joint goes anywhere, and not what the movement had of its own', () => {
    /* About the shin's own length: the foot under it stays where it is, and what is drawn is wrung like a cloth. */
    const wrung = (k: number, by = 2.4): Pose =>
      turned(standing(), 'leftFoot', about([0, 1, 0], k < 30 ? 0 : by));
    const all = found(60, (k) => ({ pose: wrung(k) }), { lets: { leaps: 999 } });
    expect(kinds(all)).toEqual(['jerks leftFoot']);
    expect(all[0]!.much).toBeCloseTo(137.5, 0);
    expect(all[0]!.seconds).toBeCloseTo(0.5, 2);
    expect(found(60, (k) => ({ pose: wrung(k), isCut: k === 30 }))).toEqual([]);
    /* What it was given does the same, or nearly. */
    const watch = new FigureWatch(JOINTS, PARTS, standing(), { lets: { leaps: 999 } });
    for (let k = 0; k < 60; k += 1)
      watch.see(wrung(k), at(0, 0, 0), FRAME, { stands: true, told: wrung(k, 2.2) });
    expect(watch.found()).toEqual([]);
  });

  it('SAYS THAT THEY LIMP WHERE THEIR HIPS COME LOWER ON ONE FOOT, step after step', () => {
    /* Two steps a second on the spot: a leg lifted, and the hips a centimetre or three lower while it is the left that carries. */
    const walks = (dip: number) => (k: number) => {
      const step = Math.floor(k / 30);
      const up = Math.sin((Math.PI * (k % 30)) / 30);
      const lifted = step % 2 === 0 ? 'right' : 'left';
      const pose = turned(standing(), `${lifted}Thigh`, about([1, 0, 0], -0.5 * up));
      turned(pose, `${lifted}Shin`, about([1, 0, 0], 0.9 * up));
      turned(pose, `${lifted}Foot`, about([1, 0, 0], -0.4 * up));
      if (lifted === 'right') pose.translation[of('hips') * 3 + 1]! -= dip * up;
      return { pose };
    };
    const lets = { slides: 9e9, sinks: 999, leaps: 999, shakes: 999, jerks: 999 };
    expect(kinds(found(480, walks(0), { lets }))).toEqual([]);
    const limp = found(480, walks(0.03), { lets });
    expect(kinds(limp)).toEqual(['limps hips']);
    /* Less what of the dip is left as the next foot touches. */
    expect(limp[0]!.much).toBeGreaterThan(20);
    expect(limp[0]!.much).toBeLessThan(31);
    /* And a leg that comes down on the other one's side, or far out: the thigh turned in or out by so much. */
    const wide = (by: number) => (k: number) => {
      const { pose } = walks(0)(k);
      const lifted = Math.floor(k / 30) % 2 === 0 ? 'right' : 'left';
      if (lifted === 'right') turned(pose, 'leftThigh', about([0, 0, 1], by));
      return { pose };
    };
    expect(kinds(found(480, wide(-0.17), { lets }))).toEqual(
      expect.arrayContaining(['crosses leftToe', 'limps feet']),
    );
    expect(kinds(found(480, wide(-0.05), { lets }))).toEqual([]);
    /* Two steps and a stop are none. */
    expect(found(100, walks(0.03), { lets })).toEqual([]);
  });

  it('IS THE SAME JUDGE AT ANY RATE', () => {
    for (const rate of [30, 144]) {
      const swings = (k: number): Pose =>
        turned(standing(), 'leftUpperArm', about([1, 0, 0], -1.2 * Math.sin((k / rate) * 14)));
      expect(
        found(rate, (k) => ({ pose: swings(k) }), {}, 1 / rate),
        `${rate}`,
      ).toEqual([]);
      expect(
        kinds(
          found(
            rate,
            (k) => ({
              pose: turned(standing(), 'leftUpperArm', about([1, 0, 0], k < rate / 2 ? 0 : -1.2)),
            }),
            {},
            1 / rate,
          ),
        ),
        `${rate}`,
      ).toContain('leaps leftHand');
    }
  });
});
