import { describe, expect, it } from 'vitest';

import { JointLimits } from '../limits.ts';
import { personLimits } from '../personLimits.ts';
import type { Pose } from '../pose.ts';
import { FRAME, JOINTS, PARTS, about, at, of, standing, turned } from './fixture.ts';
import { Skeleton } from '../skeleton.ts';
import { unevenPictures } from '../checkShown.ts';
import { FigureWatch } from './figureWatch.ts';
import type { GroundAt } from './unevenGround.ts';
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
/** How a joint hangs from the one above it. */
const pose3 = (pose: Pose, name: string, by: readonly [number, number, number]): void =>
  pose.translation.set(by, of(name) * 3);

/** How far ahead a joint of somebody who stands at nought is. */
const standIn = (name: string): number => {
  const pose = standing();
  const skeleton = new Skeleton(
    JOINTS,
    new Float32Array(JOINTS.length * 16).map((_, i) => ((i % 16) % 5 === 0 ? 1 : 0)),
  );
  skeleton.applyPose(pose);
  return skeleton.world[of(name) * 16 + 14]!;
};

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

  it('TELLS ONE FAULT ONCE where its causes are asked for: the arm that turned, and not the hand and the fingers it took along', () => {
    const watch = new FigureWatch(JOINTS, PARTS, standing());
    const all = new FigureWatch(JOINTS, PARTS, standing());
    for (let k = 0; k < 60; k += 1) {
      const pose = turned(standing(), 'leftForearm', about([1, 0, 0], k === 30 ? -1.2 : 0));
      /* And a hand of the other side that comes off its arm by itself, a little later. */
      if (k === 45) pose3(pose, 'rightHand', [0.3, -0.24, 0.05]);
      for (const one of [watch, all]) one.see(pose, at(0, 0, 0), FRAME, { stands: true });
    }
    const [arm, hand, ...more] = watch.causes();
    expect(more).toEqual([]);
    expect([arm, hand].map((one) => `${one!.kind} ${one!.name}`).sort()).toEqual([
      'jerks leftForearm',
      'leaps rightHand',
    ]);
    const [turnedOne, wentOne] = arm!.kind === 'jerks' ? [arm!, hand!] : [hand!, arm!];
    expect([...turnedOne.hangs!].sort()).toEqual(['leftFingers', 'leftHand']);
    expect(turnedOne.says).toMatch(
      /^"leftForearm" jerks: 1\d\d degrees .*, and 2 that hang from it, "leftFingers" the most: \d+ mm/,
    );
    expect(wentOne.hangs).toEqual(['rightFingers']);
    /* Each joint by itself is there as before, for whoever goes by names. */
    expect(kinds(all.found())).toEqual(
      expect.arrayContaining(['leaps leftHand', 'leaps leftFingers', 'leaps rightFingers']),
    );
  });

  it('ASKS OF SOMEBODY WHO HOLDS STILL THAT NOTHING STIRS, three millimetres of it, and asks it of nobody else', () => {
    const seen = (isStill: boolean): readonly FigureFound[] => {
      const watch = new FigureWatch(JOINTS, PARTS, standing());
      for (let k = 0; k < 90; k += 1) {
        const pose = standing();
        pose3(pose, 'leftShin', [0.01, -0.39, 0.05 + (k === 60 ? 0.003 : 0)]);
        watch.see(pose, at(0, 0, 0), FRAME, { stands: true, isStill });
      }
      return watch.causes();
    };
    expect(seen(false)).toEqual([]);
    const [knee, ...more] = seen(true);
    expect(more).toEqual([]);
    expect(knee).toMatchObject({ kind: 'stirs', name: 'leftShin' });
    expect(knee!.much).toBeGreaterThan(2.9);
    /* Slowly, as with a breath, they may go as far as they like. */
    const watch = new FigureWatch(JOINTS, PARTS, standing());
    for (let k = 0; k < 240; k += 1)
      watch.see(
        turned(standing(), 'chest', about([1, 0, 0], 0.03 * Math.sin(k / 30))),
        at(0, 0, 0),
        FRAME,
        { stands: true, isStill: true },
      );
    expect(watch.causes()).toEqual([]);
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

  it('LETS BY OF A SHAKE AS MUCH AS IT SAYS, in the measure a shake is told in', () => {
    /* A hand that goes so many millimetres to either side of where it is, there in one picture and back in the next. */
    const shakes = (mm: number, options: WatchOptions = {}): readonly FigureFound[] =>
      found(
        60,
        (k) => {
          const pose = standing();
          const [x, y, z] = pose.translation.subarray(of('leftHand') * 3, of('leftHand') * 3 + 3);
          pose3(pose, 'leftHand', [x! + ((k % 2) * 2 - 1) * (mm / 1000), y!, z!]);
          return { pose };
        },
        options,
      );
    expect(shakes(1.5)).toEqual([]);
    const [one] = shakes(2.5);
    expect(one).toMatchObject({ kind: 'shakes', name: 'leftHand' });
    expect(one!.much).toBeCloseTo(2.5, 2);
    expect(kinds(shakes(0.6, { lets: { shakes: 0.5 } }))).toContain('shakes leftHand');
    expect(shakes(0.4, { lets: { shakes: 0.5 } })).toEqual([]);
  });

  it('FINDS NOTHING IN A QUICK MOVEMENT FOR ITS PICTURES BEING UNEVEN, a short one after a long one', () => {
    /* A forearm that comes back at the end of a throw: the same whether each picture is as long as the next or not. */
    const throws = (t: number): Pose =>
      turned(standing(), 'leftUpperArm', about([1, 0, 0], -1.1 + 1.1 * Math.cos(t * 15)));
    for (const next of [() => 1 / 60, unevenPictures(57), unevenPictures(45)]) {
      const watch = new FigureWatch(JOINTS, PARTS, standing());
      let t = 0;
      for (let k = 0; k < 200; k += 1) {
        const dt = next();
        t += dt;
        watch.see(throws(t), at(0, 0, 0), dt, { stands: true });
      }
      expect(watch.found().map(({ says }) => says)).toEqual([]);
    }
  });

  it('LEAVES WHAT IT IS TOLD TO, and all that hangs from that, but for a number that is none', () => {
    const wild = (k: number): Pose =>
      turned(standing(), 'leftUpperArm', about([1, 0, 0], k < 30 ? 0 : -1.2));
    expect(kinds(found(60, (k) => ({ pose: wild(k) })))).toContain('leaps leftHand');
    expect(found(60, (k) => ({ pose: wild(k) }), { leaves: ['leftUpperArm'] })).toEqual([]);
    /* The arm turns and the hand is not watched: the arm is still said. */
    expect(kinds(found(60, (k) => ({ pose: wild(k) }), { leaves: ['leftForearm'] }))).toEqual([
      'jerks leftUpperArm',
    ]);
    const none = standing();
    none.rotation[of('leftHand') * 4] = Number.NaN;
    expect(kinds(found(3, () => ({ pose: none }), { leaves: ['leftHand'] }))).toEqual([
      'lost leftHand',
    ]);
    expect(() => new FigureWatch(JOINTS, PARTS, standing(), { leaves: ['noTail'] })).toThrow(
      /noTail/,
    );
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
    /* On the edge of a step with the toes over the drop they stand, and a hand farther out they do not. */
    const edge =
      (z: number): GroundAt =>
      (_x, at) =>
        at < z ? 0 : -0.3;
    const [toe, heel] = ['leftToe', 'leftFoot'].map((name) => standIn(name));
    expect(toe).toBeGreaterThan(heel!);
    expect(found(60, () => ({}), { ground: edge((toe! + heel!) / 2) })).toEqual([]);
    expect(kinds(found(60, () => ({}), { ground: edge(heel! - 0.05) }))).toEqual(['floats feet']);
    /* By the ground as it is, where that is told. */
    const watch = new FigureWatch(JOINTS, PARTS, standing(), { ground: () => 0.5 });
    for (let k = 0; k < 60; k += 1)
      watch.see(standing(), at(0, 0, 0, 0.5), FRAME, { stands: true });
    expect(watch.found()).toEqual([]);
  });

  it('TELLS HOW DEEP A TOE IS IN THE FACE OF A STEP BY THE SHORTEST WAY OUT, and not by how high the step is', () => {
    const toe = standIn('leftToe');
    /* A step 17 centimetres high, whose face is so far behind the ball of a foot that stands before it. */
    const step =
      (into: number): GroundAt =>
      (_x, z) =>
        z > toe - into ? 0.17 : 0;
    expect(found(60, () => ({}), { ground: step(0.01) })).toEqual([]);
    const deep = found(60, () => ({}), { ground: step(0.06) });
    expect(kinds(deep)).toEqual(['sinks leftToe', 'sinks rightToe']);
    /* Six centimetres back and it is out. In a floor it is as deep as it is under it. */
    expect(Math.abs(deep[0]!.much - 60)).toBeLessThanOrEqual(10);
    const floor = found(60, () => ({ m: at(0, 0, 0, -0.06) }), { ground: () => 0 });
    expect(floor[0]!.much).toBeCloseTo(60, 0);
    /* And one that is brought through the face of a step, high over the lower one, goes along no ground there. */
    const through = found(20, (k) => ({ m: at(0, 3 * k * FRAME - 0.5, 0, 0.05) }), {
      ground: step(0),
      lets: { leaps: 999, floats: 999, sinks: 999 },
    });
    expect(through).toEqual([]);
  });

  it('SAYS NOTHING OF THE LAST PICTURES BEFORE A FOOT IS DOWN, in which it is low and still goes ahead, and of a foot that goes along at one height it does', () => {
    /* The ball of it 30, 20, 11, 6 and 1 millimetres over the floor while it comes to rest: 1.2, 0.9, 0.6, 0.38 and 0.12 metres a second. */
    const highs = [0.03, 0.02, 0.011, 0.006, 0.001, 0, 0];
    const goes = [0, 0.02, 0.035, 0.045, 0.0514, 0.0534, 0.0534];
    const comes = (at0: readonly number[]) => (k: number) => {
      const i = Math.max(0, Math.min(6, k - 20));
      const pose = standing();
      pose.translation[of('leftToe') * 3 + 1]! += at0[i] as number;
      pose.translation[of('leftToe') * 3 + 2]! += (goes[i] as number) - 0.0534;
      return { pose };
    };
    const lets = { leaps: 999, shakes: 999, jerks: 999, slides: 120 };
    expect(found(60, comes(highs), { lets })).toEqual([]);
    expect(kinds(found(60, comes([0, 0, 0, 0, 0, 0, 0]), { lets }))).toEqual(['slides leftToe']);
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

  /**
   * Somebody whose feet go as they are told: how fast each goes over the ground, in metres a second, and how high it is, at each moment. Their body goes on at `pace`, and a foot goes where the numbers say whatever the leg over it does.
   */
  const treads = (
    pace: number,
    foot: (t: number, side: number) => { fast: number; high: number },
    rate = 60,
    seconds = 3,
    options: WatchOptions = {},
  ): readonly FigureFound[] => {
    const watch = new FigureWatch(JOINTS, PARTS, standing(), {
      lets: { leaps: 9e9, races: 9e9, shakes: 9e9, crosses: 9e9 },
      ...options,
    });
    const z = [0, 0];
    for (let k = 0; k < seconds * rate; k += 1) {
      const t = k / rate;
      const pose = standing();
      ['left', 'right'].forEach((side, i) => {
        const { fast, high } = foot(t, i);
        z[i]! += fast / rate;
        const o = of(`${side}Toe`) * 3;
        pose.translation[o + 1]! += high;
        pose.translation[o + 2]! += z[i]! - pace * t;
      });
      watch.see(pose, at(0, pace * t, 0), 1 / rate, { stands: true });
    }
    return watch.found();
  };
  /** A runner's foot, as one was measured at 4.9 metres a second: half a second a stride, 0.12 of it on the ground. It is within a finger's breadth of the ground for a moment before and after, and still fast. `slips` is how fast it goes on while it stands. */
  const runner =
    (slips = 0) =>
    (t: number, side: number): { fast: number; high: number } => {
      const at = (((t + side * 0.25) % 0.5) + 0.5) % 0.5;
      const lands = 0.12;
      const standsFor = 0.12;
      if (at < lands - 0.034 || at > lands + standsFor + 0.05)
        return { fast: 7, high: 0.02 + 0.12 * Math.abs(Math.sin(at * 6)) };
      const before = Math.max(0, lands - at);
      const after = Math.max(0, at - lands - standsFor);
      return { fast: slips + before * 125 + after * 70, high: (before + after) * 0.2 };
    };

  it('HEARS NO SLIDE IN A FOOT THAT LANDS OR LEAVES AT A RUN, low as it is and fast, AND HEARS ONE THAT DOES SLIDE', () => {
    for (const rate of [30, 60, 144]) {
      expect(
        treads(4.9, runner(), rate).map(({ says }) => says),
        `${rate}`,
      ).toEqual([]);
      const skids = treads(4.9, runner(0.6), rate);
      expect(kinds(skids).sort(), `${rate}`).toEqual(['slides leftToe', 'slides rightToe']);
      expect(skids[0]!.much, `${rate}`).toBeGreaterThan(550);
      expect(skids[0]!.much, `${rate}`).toBeLessThan(700);
    }
    /* A walk whose foot goes on by a third of a metre a second while it stands, and one that brakes on ice. */
    const walks = (t: number, side: number, fast: number) => {
      const at = (t + side * 0.5) % 1;
      return at < 0.6 ? { fast, high: 0 } : { fast: 3, high: 0.05 };
    };
    expect(kinds(treads(1.4, (t, side) => walks(t, side, 0.3))).sort()).toEqual([
      'slides leftToe',
      'slides rightToe',
    ]);
    expect(treads(1.4, (t, side) => walks(t, side, 0.05))).toEqual([]);
    const brakes = (t: number) => ({ fast: Math.max(0, 2 - 6 * Math.max(0, t - 1)), high: 0 });
    expect(kinds(treads(0, (t) => (t < 1 ? { fast: 0, high: 0 } : brakes(t))))).toEqual(
      expect.arrayContaining(['slides leftToe']),
    );
  });

  it('KNOWS THAT A RUNNER FLIES between two steps, and says so of one who floats', () => {
    /* A quarter of a second with neither foot down. */
    const bounds = (t: number, side: number) => {
      const at = (t + side * 0.35) % 0.7;
      return at < 0.1 ? { fast: 0, high: 0 } : { fast: 7, high: 0.1 };
    };
    expect(treads(5, bounds)).toEqual([]);
    /* Somebody who stands about for as long over the ground is not. */
    expect(kinds(treads(0.5, (t, side) => ({ ...bounds(t, side), fast: 0.5 })))).toContain(
      'floats feet',
    );
    expect(kinds(treads(5, () => ({ fast: 5, high: 0.08 })))).toEqual(['floats feet']);
  });

  it('SAYS NOTHING THAT IS NO NUMBER OF SOMEBODY WHO COMES DOWN ON BOTH FEET AT ONCE, over and over', () => {
    /* The step of the first of the two was over before anything of it was seen. */
    const hops = (k: number): { m: number[] } => ({
      m: at(0, 0, 0, 0.12 * Math.max(0, Math.sin((k * Math.PI) / 12))),
    });
    const lifts = (k: number): Pose =>
      k % 24 === 18 ? turned(standing(), 'leftThigh', about([1, 0, 0], -0.5)) : standing();
    const all = found(600, (k) => ({ ...hops(k), pose: lifts(k) }), {
      ground: () => 0,
      lets: { limps: 0, leaps: 9e9, jerks: 9e9, slides: 9e9, races: 9e9, floats: 9e9 },
    });
    for (const { much, says } of all) expect(Number.isFinite(much), says).toBe(true);
  });

  it('A LIMP IS TOLD BY HOW MUCH OF THEIR STRIDE IT IS: too much for a walk is what a runner sways by', () => {
    /* Two and a half steps a second on the spot. The hips are lowest in the middle of each, by so much, and lower by so much more on the left foot. */
    const strides = (bounce: number, dip: number): string[] => {
      const lets = { leaps: 9e9, races: 9e9, shakes: 9e9, crosses: 9e9, slides: 9e9, jerks: 9e9 };
      return kinds(
        found(
          480,
          (k) => {
            const carries = Math.floor(k / 24) % 2 === 0 ? 'left' : 'right';
            const u = Math.sin((Math.PI * (k % 24)) / 24);
            const pose = standing();
            turned(
              pose,
              carries === 'left' ? 'rightThigh' : 'leftThigh',
              about([1, 0, 0], -0.6 * u),
            );
            const low = (bounce + (carries === 'left' ? dip : 0)) * u;
            /* The legs stay where they are. */
            pose.translation[1]! -= low;
            for (const side of ['left', 'right'])
              pose.translation[of(`${side}Thigh`) * 3 + 1]! += low;
            return { pose };
          },
          { lets },
        ),
      );
    };
    expect(strides(0.03, 0.02)).toEqual(['limps hips']);
    expect(strides(0.1, 0.02)).toEqual([]);
    expect(strides(0.1, 0.06)).toEqual(['limps hips']);
  });

  it('MEASURES A LEAP AGAINST THE POSE THEY WERE GIVEN, where it was told: a fast hand is the movement’s own', () => {
    /* A hand out and back within a fifth of a second, a hundred millimetres off its way in a picture, and drawn a picture late. */
    const strikes = (k: number): Pose =>
      turned(standing(), 'rightUpperArm', about([1, 0, 0], -0.4 * (1 - Math.cos(k * 0.6))));
    const hears = (more: (k: number) => Pose, isTold = true): string[] => {
      const watch = new FigureWatch(JOINTS, PARTS, standing(), { lets: { jerks: 9e9 } });
      for (let k = 0; k < 90; k += 1)
        watch.see(more(k), at(0, 0, 0), FRAME, {
          stands: true,
          ...(isTold ? { told: strikes(k) } : {}),
        });
      return kinds(watch.found());
    };
    expect(hears(strikes, false)).toContain('leaps rightHand');
    expect(hears(strikes)).toEqual([]);
    /* And as it comes a picture or three late, which is what the weight of an arm does to it. */
    for (const late of [1, 2, 3])
      expect(
        hears((k) => strikes(Math.max(0, k - late))),
        `${late}`,
      ).toEqual([]);
    /* What is done to them after it is not in it: the other hand, and the same one by more than the movement ever is. */
    const thrown = (k: number, joint: string, by: number): Pose =>
      k === 45 ? turned(strikes(k), joint, about([0, 0, 1], by)) : strikes(k);
    expect(hears((k) => thrown(k, 'leftUpperArm', 0.5))).toContain('leaps leftHand');
    expect(hears((k) => thrown(k, 'rightUpperArm', 1.6))).toContain('leaps rightHand');
    /* A movement that is another one in the next picture is no movement, and what is drawn so is seen so. */
    const cut = (k: number): Pose =>
      turned(standing(), 'leftUpperArm', about([1, 0, 0], k < 45 ? 0 : -1.5));
    const watch = new FigureWatch(JOINTS, PARTS, standing());
    for (let k = 0; k < 90; k += 1)
      watch.see(cut(k), at(0, 0, 0), FRAME, { stands: true, told: cut(k) });
    expect(kinds(watch.found())).toContain('leaps leftHand');
  });

  it('ASKS OF WHAT IS DRAWN ALONE WHERE THE MOVEMENT IT WAS GIVEN IS SUDDENLY ANOTHER, and lets it go as far as the hardest there is', () => {
    /* Somebody who is told to do something else from one picture to the next, and is drawn going over to it, a share of what is left in each. */
    const goes = (share: number, by: number): readonly string[] => {
      const watch = new FigureWatch(JOINTS, PARTS, standing(), { lets: { jerks: 999 } });
      let left = 1;
      for (let k = 0; k < 90; k += 1) {
        const told = turned(standing(), 'leftUpperArm', about([1, 0, 0], k < 45 ? 0 : by));
        if (k >= 45) left *= 1 - share;
        const pose = turned(
          standing(),
          'leftUpperArm',
          about([1, 0, 0], k < 45 ? 0 : by * (1 - left)),
        );
        watch.see(pose, at(0, 0, 0), FRAME, { stands: true, told });
      }
      return kinds(watch.found());
    };
    /* The hand is 40 cm somewhere else at once, and is drawn 13 cm of that farther on in the first picture. */
    expect(goes(0.3, -0.8)).toEqual([]);
    expect(goes(0.6, -0.8)).toContain('leaps leftHand');
    expect(goes(1, -0.8)).toContain('leaps leftHand');
  });

  it('LEAVES OUT A PICTURE THAT CAME A MOMENT AFTER THE LAST, and has its time in the next one', () => {
    /* A test that steps the game, and a page that draws one of its own a tenth of a millisecond later, a hair farther on. */
    const waves = (t: number): Pose =>
      turned(standing(), 'leftUpperArm', about([1, 0, 0], -0.8 * Math.sin(t * 7)));
    const watch = new FigureWatch(JOINTS, PARTS, standing(), { lets: { shakes: 0.5 } });
    for (let k = 0; k < 120; k += 1) {
      watch.see(waves(k / 60), at(0, 0, 0), FRAME - 1e-4, { stands: true });
      watch.see(waves(k / 60 + 3e-3), at(0, 0, 0), 1e-4, { stands: true });
      watch.see(waves(k / 60 + 3e-3), at(0, 0, 0), 0, { stands: true });
    }
    expect(watch.found().map(({ says }) => says)).toEqual([]);
    /* Nothing is lost by it: what goes on is found, and at its second. */
    const late = new FigureWatch(JOINTS, PARTS, standing());
    for (let k = 0; k < 1200; k += 1)
      late.see(
        turned(standing(), 'leftUpperArm', about([1, 0, 0], k < 600 ? 0 : -1.2)),
        at(0, 0, 0),
        1e-3,
        { stands: true },
      );
    const hand = late.found().find(({ name, kind }) => name === 'leftHand' && kind === 'leaps')!;
    expect(hand.seconds).toBeCloseTo(0.6, 2);
    /* A cut that falls on such a picture is a cut. */
    const cuts = new FigureWatch(JOINTS, PARTS, standing());
    for (let k = 0; k < 60; k += 1)
      cuts.see(
        turned(standing(), 'leftUpperArm', about([1, 0, 0], k < 30 ? 0 : -1.2)),
        at(0, 0, 0),
        k === 30 ? 0 : FRAME,
        { stands: true, isCut: k === 30 },
      );
    expect(cuts.found()).toEqual([]);
  });

  it('TELLS OF EACH AS IT IS SEEN, to whoever asked for that, with one object and nothing else', () => {
    const heard: { key: string; at: number; pictures: number; isFound: boolean }[] = [];
    const objects = new Set<object>();
    const watch = new FigureWatch(JOINTS, PARTS, standing(), {
      lets: { leaps: 9e9, races: 9e9, shakes: 9e9, jerks: 9e9 },
      ground: () => 0,
      onFault: (fault) => {
        objects.add(fault);
        heard.push({
          key: `${fault.kind} ${fault.name} ${fault.joint === of('leftToe')}`,
          at: Math.round(fault.seconds * 60),
          pictures: fault.pictures,
          isFound: fault.isFound,
        });
      },
    });
    /* In the ground for two pictures, which is a blur, and later for six. */
    const sinks = (k: number): boolean => k === 10 || k === 11 || (k >= 30 && k < 36);
    for (let k = 0; k < 60; k += 1) {
      const pose = standing();
      if (sinks(k)) pose.translation[of('leftToe') * 3 + 1]! -= 0.05;
      watch.see(pose, at(0, 0, 0), FRAME, { stands: true });
    }
    expect(heard.map(({ at }) => at)).toEqual([10, 11, 30, 31, 32, 33, 34, 35]);
    expect(new Set(heard.map(({ key }) => key))).toEqual(new Set(['sinks leftToe true']));
    expect(heard.map(({ pictures }) => pictures)).toEqual([1, 2, 1, 2, 3, 4, 5, 6]);
    expect(heard.map(({ isFound }) => isFound)).toEqual(
      [0, 0, 0, 0, 1, 1, 1, 1].map((x) => x === 1),
    );
    expect(objects.size).toBe(1);
    /* `found` has the six and not the two. */
    expect(watch.found().map(({ pictures }) => pictures)).toEqual([6]);
  });

  describe('is never told a value that is no number', () => {
    const sound = (all: readonly FigureFound[]): void => {
      for (const { much, seconds, says } of all) {
        expect(Number.isFinite(much), says).toBe(true);
        expect(Number.isFinite(seconds), says).toBe(true);
      }
    };
    const NAMES = JOINTS.map(({ name }) => name);

    it('ASKED BEFORE IT SAW ANYTHING, and says that it saw nothing', () => {
      const watch = new FigureWatch(JOINTS, PARTS, standing());
      expect(watch.found()).toEqual([]);
      expect(watch.pictures).toBe(0);
      watch.see(standing(), at(0, 0, 0), 0, { stands: true });
      expect(watch.pictures).toBe(1);
      watch.see(standing(), at(0, 0, 0), FRAME, { stands: true });
      expect(watch.pictures).toBe(2);
      sound(watch.found());
    });

    it('OUT OF PICTURES OF NO LENGTH, TWO THAT ARE THE SAME, a leap to somewhere else, and a leg straight to the last bit', () => {
      const straight = standing();
      for (const side of ['left', 'right'])
        for (const bone of ['Shin', 'Foot']) pose3(straight, `${side}${bone}`, [0, -0.39, 0]);
      const zero = standing();
      for (const bone of ['leftToe', 'rightShin', 'leftHand', 'head']) pose3(zero, bone, [0, 0, 0]);
      const long = standing();
      for (let c = 0; c < 4; c += 1) long.rotation[of('leftShin') * 4 + c]! *= 1.0000005;
      const none = standing();
      none.rotation.fill(0, of('leftForearm') * 4, of('leftForearm') * 4 + 4);
      const limits = new JointLimits(JOINTS, standing(), personLimits(JOINTS, standing(), PARTS));
      for (const [i, pose] of [straight, zero, long, none].entries())
        for (const dt of [FRAME, 0, 1e-9, 1]) {
          const watch = new FigureWatch(JOINTS, PARTS, standing(), {
            limits,
            lets: Object.fromEntries(
              ['leaps', 'races', 'shakes', 'jerks', 'slides', 'sinks', 'past', 'limps'].map(
                (kind) => [kind, 0],
              ),
            ),
          });
          for (let k = 0; k < 12; k += 1)
            watch.see(k % 3 === 0 ? standing() : pose, at(k === 6 ? 1e6 : 0, 0, 0), dt, {
              stands: true,
              told: pose,
            });
          sound(watch.found());
          expect(
            watch.found().filter(({ kind }) => kind === 'lost'),
            `${i} at ${dt}`,
          ).toEqual([]);
        }
    });

    it('SAYS WHICH JOINT THE POSE IS BROKEN AT, AND WHEN, and goes on with the rest once it is whole', () => {
      for (const [of3, name] of [
        ['rotation', 'leftForearm'],
        ['translation', 'spine'],
        ['scale', 'rightShin'],
      ] as const)
        for (const bad of [Number.NaN, Infinity]) {
          const broken = standing();
          broken[of3][of(name) * (of3 === 'rotation' ? 4 : 3)] = bad;
          const all = found(120, (k) => ({
            pose:
              k === 30
                ? broken
                : turned(standing(), 'rightUpperArm', about([1, 0, 0], k < 90 ? 0 : -1.2)),
          }));
          sound(all);
          /* That joint and none that hangs from it, once, and nothing is taken for a leap out of nowhere. */
          expect(all.filter(({ kind }) => kind === 'lost').map(({ says }) => says)).toEqual([
            `"${name}" is not a number at 0.50 s`,
          ]);
          expect(all.filter(({ seconds }) => seconds < 1.4).length).toBe(1);
          expect(kinds(all)).toContain('leaps rightHand');
        }
      expect(NAMES).toContain('leftForearm');
    });

    it('AND WHAT ELSE IT WAS TOLD: where they are, the pose they were given, how long it was, and what is let by', () => {
      const lost = (all: readonly FigureFound[]): string[] =>
        all.filter(({ kind }) => kind === 'lost').map(({ name }) => name);
      const m = at(0, 0, 0);
      m[12] = Number.NaN;
      expect(lost(found(3, (k) => (k === 1 ? { m } : {})))).toEqual(['where they are']);
      const watch = new FigureWatch(JOINTS, PARTS, standing());
      const told = standing();
      told.rotation[of('neck') * 4 + 3] = Number.NaN;
      for (let k = 0; k < 9; k += 1)
        watch.see(standing(), at(0, 0, 0), k === 5 ? Number.NaN : FRAME, {
          stands: true,
          told: k === 2 ? told : standing(),
        });
      expect(lost(watch.found()).sort()).toEqual(['how long it was', 'neck, as it was told']);
      sound(watch.found());
      expect(
        () => new FigureWatch(JOINTS, PARTS, standing(), { lets: { slides: Number.NaN } }),
      ).toThrow('slides');
      /* No ground under one foot, or under both. */
      for (const none of [
        (x: number) => (x > 0 ? Number.NaN : 0),
        () => Number.NaN,
        () => -Infinity,
      ]) {
        const over = found(60, (k) => ({ m: at(0, 0.03 * k, 0) }), {
          ground: none,
          lets: { limps: 0, floats: 0, sinks: 0 },
        });
        sound(over);
        expect(lost(over)).toEqual([]);
      }
    });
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
