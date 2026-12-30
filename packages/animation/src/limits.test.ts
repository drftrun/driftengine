import type { Joint, JointLimit } from '@driftengine/drft';
import { quat, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { JointLimits } from './limits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';

const DEG = 180 / Math.PI;
const X = [1, 0, 0] as const;
const Y = [0, 1, 0] as const;
const Z = [0, 0, 1] as const;

/** A thigh and a shin, or an upper arm and a forearm: two joints, the second hanging from the first. */
const JOINTS: readonly Joint[] = [
  { name: 'upper', parent: -1 },
  { name: 'lower', parent: 0 },
];
/** Folds back by turning about x, as a knee under a body that faces +z does. */
const KNEE: JointLimit = { joint: 1, kind: 'hinge', axis: X, from: -5, to: 140 };
/** A bone that hangs down and goes far ahead, little back, some out and less in. */
const SHOULDER: JointLimit = {
  joint: 0,
  kind: 'ball',
  axis: [0, -1, 0],
  toward: Z,
  swing: [160, 50, 40, 110],
  twist: [-60, 90],
};

const turn = (axis: readonly [number, number, number], degrees: number): quat =>
  quat.setAxisAngle(quat.create(), axis as unknown as vec3, degrees / DEG);
const chain = (...turns: quat[]): quat =>
  turns.reduce((a, b) => quat.multiply(quat.create(), a, b), quat.create());
const put = (pose: Pose, joint: number, q: quat): Pose => {
  pose.rotation.set(q, joint * 4);
  return pose;
};
const at = (pose: Pose, joint: number): quat =>
  quat.fromValues(
    ...(pose.rotation.subarray(joint * 4, joint * 4 + 4) as unknown as [
      number,
      number,
      number,
      number,
    ]),
  );
/** How far apart two turns are, in degrees: by the straight line between them, since `acos` is blind to a hundredth of one. */
const apart = (a: quat, b: quat): number => {
  const sign = quat.dot(a, b) < 0 ? -1 : 1;
  const line = Math.hypot(...[0, 1, 2, 3].map((c) => (a[c] as number) - (b[c] as number) * sign));
  return 4 * DEG * Math.asin(Math.min(1, line / 2));
};
const held = (limit: JointLimit, q: quat, mode: 'soft' | 'hard' = 'hard'): [quat, number] => {
  const limits = new JointLimits(JOINTS, createPose(2), [limit], mode);
  const pose = put(createPose(2), limit.joint, q);
  limits.apply(pose);
  return [at(pose, limit.joint), limits.past[limit.joint] as number];
};

describe('a hinge', () => {
  it('STOPS AT EITHER END OF ITS WAY, and what is between them is left as it was', () => {
    for (const [asked, kept, past] of [
      [160, 140, 20],
      [-30, -5, 25],
      [90, 90, 0],
      [0, 0, 0],
    ] as const) {
      const [q, much] = held(KNEE, turn(X, asked));
      expect(apart(q, turn(X, kept)), `asked for ${asked}`).toBeLessThan(0.01);
      expect(much, `asked for ${asked}`).toBeCloseTo(past, 2);
    }
  });

  it('turns about its own line and no other, but for the play it is given', () => {
    const bent = chain(turn(Z, 30), turn(X, 80));
    const [stiff, much] = held(KNEE, bent);
    expect(much).toBeCloseTo(30, 2);
    expect(apart(stiff, turn(X, 80))).toBeLessThan(0.01);
    const [loose, less] = held({ ...KNEE, play: 12 }, bent);
    expect(less).toBeCloseTo(18, 2);
    expect(apart(loose, chain(turn(Z, 12), turn(X, 80)))).toBeLessThan(0.01);
  });

  it('GOES BACK THE NEAR WAY ROUND where it was folded right through its end', () => {
    /* 200 folded is 160 the other way, which is 135 from -5 and 60 from 140 through the end it went past. */
    const [q, past] = held(KNEE, turn(X, 200));
    expect(past).toBeCloseTo(60, 2);
    expect(apart(q, turn(X, 140))).toBeLessThan(0.01);
    /* And back to where it begins, where that is the nearer: 170 is 150 over 20, and 90 under -100. */
    const [low, under] = held({ ...KNEE, from: -100, to: 20 }, turn(X, 170));
    expect(under).toBeCloseTo(90, 2);
    expect(apart(low, turn(X, -100))).toBeLessThan(0.01);
  });
});

describe('a ball', () => {
  /** The bone swung ahead, and then to its side. Down turned about x by a negative angle comes ahead, as a leg is lifted. */
  const ahead = (degrees: number): quat => turn(X, -degrees);

  it('SWINGS FARTHER ONE WAY THAN ANOTHER, and is brought back along the way it went', () => {
    for (const [q, kept, past] of [
      [ahead(170), ahead(160), 10],
      [ahead(120), ahead(120), 0],
      [ahead(-80), ahead(-50), 30],
      /* down x ahead is -x, so `aside` is toward -x: down turned about z by a negative angle. */
      [turn(Z, -70), turn(Z, -40), 30],
      [turn(Z, 70), turn(Z, 70), 0],
      [turn(Z, 125), turn(Z, 110), 15],
    ] as const) {
      const [out, much] = held(SHOULDER, q);
      expect(apart(out, kept)).toBeLessThan(0.02);
      expect(much).toBeCloseTo(past, 1);
    }
  });

  /** Swung so far toward a way between back and `aside`, so many degrees from the first. */
  const oblique = (degrees: number, off: number): quat =>
    turn([Math.cos(off / DEG), 0, -Math.sin(off / DEG)], degrees);

  it('and between two of its ways it comes back to the nearest edge of an ellipse in half sines', () => {
    /* Worked out by bisection on x = a2 px / (t + a2), y = b2 py / (t + b2), for a = sin 25 and b = sin 20. */
    const [out, past] = held(SHOULDER, oblique(90, 45));
    expect(past).toBeCloseTo(45.246, 1);
    expect(apart(out, oblique(45.132, 39.464))).toBeLessThan(0.02);
  });

  it('AN ELBOW THAT LEANS A LITTLE AS IT FOLDS IS SET STRAIGHT AND NOT UNFOLDED', () => {
    const elbow: JointLimit = { ...SHOULDER, swing: [5, 155, 20, 20] };
    const [out, past] = held(elbow, oblique(120, 15));
    expect(past).toBeCloseTo(17.879, 1);
    expect(apart(out, oblique(108.206, 6.983))).toBeLessThan(0.05);
  });

  it('AN ELBOW IS OUT OF THE PLANE IT FOLDS IN BY AS MUCH HOWEVER FAR IT IS FOLDED, and turned over by as much', () => {
    const elbow: JointLimit = {
      ...SHOULDER,
      swing: [155, 5, 20, 20],
      twist: [-60, 70],
      folds: true,
    };
    const limits = new JointLimits(JOINTS, createPose(2), [elbow], 'report');
    /* Folded about the line across it, then leant to its side about the line across both, and then turned over about its own length. */
    const elbowAt = (fold: number, out: number, over = 0): quat =>
      chain(ahead(fold), turn(Z, out), turn([0, -1, 0], over));
    const past = (fold: number, out: number, over = 0): number =>
      limits.pastOf(0, elbowAt(fold, out, over));
    /* As a ball, folded by 140 and 15 out of it was 41 past, and one of 150 was 57. */
    for (const fold of [0, 45, 90, 110, 125, 140, 150]) {
      for (const out of [0, 5, 10, 15, 19.9]) {
        expect([fold, out, past(fold, out)]).toEqual([fold, out, 0]);
        expect([fold, -out, past(fold, -out)]).toEqual([fold, -out, 0]);
      }
      expect(past(fold, 25), `${fold}`).toBeCloseTo(5, 1);
      expect(past(fold, 10, 69.9), `${fold}`).toBe(0);
      expect(past(fold, 10, 80), `${fold}`).toBeCloseTo(10, 1);
      expect(past(fold, -10, -80), `${fold}`).toBeCloseTo(20, 1);
      expect(limits.foldOf(0, elbowAt(fold, 12, 30)).map((x) => Math.round(x * 100) / 100)).toEqual(
        [fold, -12, 30],
      );
    }
    /* Straight, and the wrong way by more than it goes; folded farther than it does. */
    expect(past(-4.9, 0)).toBe(0);
    expect(past(-15, 10)).toBeCloseTo(10, 1);
    expect(past(165, 0)).toBeCloseTo(10, 1);
    /* Put right each by itself, the others as they were. */
    const [back, far] = held(elbow, elbowAt(140, 35, 90));
    expect(far).toBeCloseTo(20, 1);
    expect(apart(back, elbowAt(140, 20, 70))).toBeLessThan(0.05);
    const [soft] = held(elbow, elbowAt(140, 35, 0), 'soft');
    const [fold, out, over] = limits.foldOf(0, soft);
    expect(Math.abs(fold! - 140) + Math.abs(over!)).toBeLessThan(0.05);
    expect(Math.abs(out!)).toBeGreaterThan(17);
    expect(Math.abs(out!)).toBeLessThan(20);
  });

  it('TWISTS ABOUT ITS BONE only so far, wherever the bone points', () => {
    const [out, past] = held(SHOULDER, chain(ahead(90), turn([0, -1, 0], 130)));
    expect(past).toBeCloseTo(40, 1);
    expect(apart(out, chain(ahead(90), turn([0, -1, 0], 90)))).toBeLessThan(0.02);
    const [other] = held(SHOULDER, chain(ahead(90), turn([0, -1, 0], -100)));
    expect(apart(other, chain(ahead(90), turn([0, -1, 0], -60)))).toBeLessThan(0.02);
  });

  it('swings and twists at once, and each is kept without the other being touched', () => {
    /* Swung about a line between two of its ways, and twisted: only the twist is past, and only it is changed. */
    const [bone, way] = [[0, -1, 0] as const, [-Math.SQRT1_2, 0, Math.SQRT1_2] as const];
    const [out, past] = held(SHOULDER, chain(turn(way, 60), turn(bone, 120)));
    expect(past).toBeCloseTo(30, 1);
    expect(apart(out, chain(turn(way, 60), turn(bone, 90)))).toBeLessThan(0.02);
    /* And the other way about: swung too far, with a twist that is well within. */
    const [back, far] = held(SHOULDER, chain(oblique(80, 45), turn(bone, 50)));
    expect(far).toBeCloseTo(35.322, 1);
    expect(apart(back, chain(oblique(45.019, 40.103), turn(bone, 50)))).toBeLessThan(0.02);
  });

  it('counts from the middle of its room, where that is not how it rests', () => {
    /* An arm built hanging down, whose room is a cone of 60 about straight ahead. */
    const arm: JointLimit = {
      joint: 0,
      kind: 'ball',
      axis: [0, -1, 0],
      about: Z,
      toward: Y,
      swing: [60, 60, 60, 60],
      twist: [-45, 45],
    };
    expect(held(arm, ahead(90))[1]).toBe(0);
    const [out, past] = held(arm, quat.create());
    expect(past).toBeCloseTo(30, 1);
    expect(apart(out, ahead(30))).toBeLessThan(0.02);
  });

  it('TWISTS AS FAR AS IT DOES WHERE IT POINTS, where that is not the same everywhere', () => {
    /* Three a side: ends of 80 ahead, of 40 in the middle and of 10 back, whatever it does to its sides. */
    const row = (x: number): number[] => [x, x, x];
    const limit: JointLimit = {
      ...SHOULDER,
      twists: {
        side: 3,
        from: [...row(-10), ...row(-40), ...row(-80)],
        to: [...row(10), ...row(40), ...row(80)],
      },
    } as JointLimit;
    const bone = [0, -1, 0] as const;
    expect(held(limit, turn(bone, 60))[1]).toBeCloseTo(20, 1);
    /* Half way ahead in sines, which is 60 degrees of swing: 2 asin of half way from sin 20 to sin 40 is 59.00. */
    expect(held(limit, chain(ahead(60), turn(bone, 100)))[1]).toBeCloseTo(100 - 59.0, 1);
    expect(held(limit, chain(ahead(60), turn(bone, 59)))[1]).toBe(0);
    /* Back is held to its edge at 50 first, and to what it twists there and not where it was. */
    const [out, past] = held(limit, chain(ahead(-90), turn(bone, 60)));
    expect(past).toBeCloseTo(40, 1);
    expect(held(limit, out)[1]).toBeLessThan(0.02);
    expect(() =>
      held({ ...limit, twists: { side: 3, from: [0], to: [0] } } as JointLimit, turn(X, 1)),
    ).toThrow(/twists of "upper"/);
  });

  it('nothing it is given comes back as something that is no turn at all', () => {
    for (const q of [turn(X, 180), turn(Y, 180), turn(Z, 180), chain(turn(X, 180), turn(Y, 90))])
      for (const mode of ['soft', 'hard'] as const) {
        const [out] = held(SHOULDER, q, mode);
        expect(quat.length(out)).toBeCloseTo(1, 5);
      }
  });
});

describe('any limit and any turn at all', () => {
  it('A STOP HOLDS: what was put right is not found wrong when it is looked at again', () => {
    let seed = 1;
    const some = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const way = (): [number, number, number] => [some() - 0.5, some() - 0.5, some() - 0.5];
    const room = (): number => [0, 1, 5, 20, 60, 120, 179][Math.floor(some() * 7)] as number;
    for (let k = 0; k < 400; k += 1) {
      const limit: JointLimit = {
        joint: 0,
        kind: 'ball',
        axis: way(),
        about: way(),
        toward: way(),
        swing: [room(), room(), room(), room()],
        twist: [-180 * some(), 180 * some()],
      };
      const limits = new JointLimits(JOINTS, createPose(2), [limit]);
      for (const mode of ['hard', 'soft'] as const)
        for (let i = 0; i < 5; i += 1) {
          const [x, y] = [way(), way()];
          const pose = put(createPose(2), 0, quat.normalize(quat.create(), [...x, y[0]]));
          limits.setMode(mode);
          limits.apply(pose);
          expect(quat.length(at(pose, 0))).toBeCloseTo(1, 5);
          /* A sixteenth of a degree is what single precision leaves beside a way with no room in it. */
          expect(limits.pastOf(0, pose.rotation), JSON.stringify(limit)).toBeLessThan(0.0625);
        }
    }
  });
});

describe('a skeleton bound with turns of its own', () => {
  it('IS HELD TO THE SAME PLACES, since a limit is told in the joint as it rests', () => {
    const [bound, own] = [chain(turn(Y, 70), turn(Z, 20)), chain(turn(Z, -110), turn(X, 35))];
    const rest = put(put(createPose(2), 0, bound), 1, own);
    const limits = new JointLimits(JOINTS, rest, [KNEE], 'hard');
    const pose = put(put(createPose(2), 0, bound), 1, chain(own, turn(X, 170)));
    expect(limits.apply(pose)).toBe(1);
    expect(apart(at(pose, 1), chain(own, turn(X, 140)))).toBeLessThan(0.01);
    expect(limits.past[1]).toBeCloseTo(30, 2);

    const ball = new JointLimits(JOINTS, rest, [SHOULDER], 'hard');
    put(pose, 0, chain(bound, turn(X, 80)));
    expect(ball.apply(pose)).toBe(1);
    expect(apart(at(pose, 0), chain(bound, turn(X, 50)))).toBeLessThan(0.02);
  });
});

describe('how a limit is kept', () => {
  it('SOFT GIVES MORE AND MORE BEFORE THE END AND NEVER REACHES IT, and is not felt before that', () => {
    let last = -Infinity;
    for (let asked = 0; asked <= 175; asked += 5) {
      const [q] = held(KNEE, turn(X, asked), 'soft');
      const got = apart(q, quat.create());
      if (asked >= 5 && asked <= 130) expect(got).toBeCloseTo(asked, 1);
      expect(got).toBeLessThan(140);
      expect(got).toBeGreaterThan(last - 1e-3);
      last = got;
    }
    expect(last).toBeGreaterThan(139);
    /* At its very end it is 10 tanh(1) past where it began to give. */
    expect(apart(held(KNEE, turn(X, 140), 'soft')[0], quat.create())).toBeCloseTo(137.616, 2);
  });

  it('and a swing gives toward its edge as a twist does toward its end', () => {
    expect(apart(held(SHOULDER, turn(X, -149), 'soft')[0], turn(X, -149))).toBeLessThan(0.01);
    /* At 160 of 160: 2 asin(sin 80 - g + g tanh 1), with g what the last ten degrees are of it, sin 80 - sin 75. */
    expect(apart(held(SHOULDER, turn(X, -160), 'soft')[0], turn(X, -157.22))).toBeLessThan(0.02);
  });

  it('REPORT SAYS HOW FAR AND CHANGES NOTHING, and off does not look', () => {
    for (const [mode, past, count] of [
      ['report', 20, 1],
      ['off', 0, 0],
    ] as const) {
      const limits = new JointLimits(JOINTS, createPose(2), [KNEE], mode);
      const pose = put(createPose(2), 1, turn(X, 160));
      const before = [...pose.rotation];
      expect(limits.apply(pose)).toBe(count);
      expect([...pose.rotation]).toEqual(before);
      expect(limits.past[1]).toBeCloseTo(past, 2);
    }
  });

  it('is said for one joint alone, by its name, and for as much of it as is asked', () => {
    const limits = new JointLimits(JOINTS, createPose(2), [KNEE, SHOULDER], 'hard');
    limits.setMode('off', 'lower');
    expect([limits.modeOf('lower'), limits.modeOf('upper')]).toEqual(['off', 'hard']);
    const pose = put(put(createPose(2), 1, turn(X, 170)), 0, turn(X, 80));
    limits.apply(pose, 0.5);
    /* A broken knee is left as it is; the upper one, at 80 of 50, is brought half the way back in sines: 2 asin((sin 40 + sin 25) / 2). */
    expect(apart(at(pose, 1), turn(X, 170))).toBeLessThan(1e-3);
    expect(apart(at(pose, 0), turn(X, 64.38))).toBeLessThan(0.02);
    limits.setMode('hard');
    expect(limits.modeOf('lower')).toBe('hard');
    expect(limits.apply(put(put(createPose(2), 1, turn(X, 90)), 0, turn(X, 20)))).toBe(0);
  });

  it('refuses what it cannot keep, and says which joint', () => {
    const make = (limit: JointLimit) => () => new JointLimits(JOINTS, createPose(2), [limit]);
    expect(make({ ...KNEE, joint: 7 })).toThrow(/joint 7/);
    expect(make({ ...KNEE, axis: [0, 0, 0] })).toThrow(/lower/);
    expect(make({ ...KNEE, from: 20, to: 10 })).toThrow(/lower.*20.*10/);
    expect(make({ ...SHOULDER, toward: [0, 2, 0] })).toThrow(/upper/);
    expect(() => new JointLimits(JOINTS, createPose(2), [KNEE, KNEE])).toThrow(/lower.*twice/);
    expect(() => new JointLimits(JOINTS, createPose(2), [KNEE]).setMode('off', 'elbow')).toThrow(
      /elbow/,
    );
  });
});
