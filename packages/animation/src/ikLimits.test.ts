import type { Joint } from '@driftengine/drft';
import { quat, vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { readTwoBone, solveTwoBone } from './ik.ts';
import { JointLimits } from './limits.ts';
import { personLimits } from './personLimits.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

type V = [number, number, number];
/** Half of somebody who faces +z, both halves alike: a chest and hips, and a limb of each kind on either side. */
const ROWS: readonly (readonly [string, string | null, V])[] = [
  ['hips', null, [0, 0.95, 0]],
  ['chest', 'hips', [0, 0.3, 0]],
  ['neck', 'chest', [0, 0.2, 0]],
  ['head', 'neck', [0, 0.1, 0]],
  ...([1, -1] as const).flatMap((s): [string, string, V][] => {
    const side = s > 0 ? 'L' : 'R';
    return [
      [`arm.${side}`, 'chest', [0.18 * s, 0.15, 0]],
      [`fore.${side}`, `arm.${side}`, [0.06 * s, -0.27, 0]],
      [`hand.${side}`, `fore.${side}`, [0.05 * s, -0.24, 0]],
      [`thigh.${side}`, 'hips', [0.09 * s, -0.05, 0]],
      [`shin.${side}`, `thigh.${side}`, [0, -0.42, 0]],
      [`foot.${side}`, `shin.${side}`, [0, -0.4, 0]],
      [`toe.${side}`, `foot.${side}`, [0, -0.06, 0.13]],
    ];
  }),
];
const NAMES = ROWS.map(([name]) => name);
const JOINTS: Joint[] = ROWS.map(([name, up]) => ({
  name,
  parent: up === null ? -1 : NAMES.indexOf(up),
}));
const sideOf = (s: string) => ({
  upperArm: `arm.${s}`,
  forearm: `fore.${s}`,
  hand: `hand.${s}`,
  thigh: `thigh.${s}`,
  shin: `shin.${s}`,
  foot: `foot.${s}`,
  toe: `toe.${s}`,
});
const standing = (): Pose => {
  const pose = createPose(NAMES.length);
  ROWS.forEach(([, , at], j) => pose.translation.set(at, j * 3));
  return pose;
};
const LIMITS = () =>
  new JointLimits(
    JOINTS,
    standing(),
    personLimits(JOINTS, standing(), {
      neck: 'neck',
      head: 'head',
      left: sideOf('L'),
      right: sideOf('R'),
    }),
    'hard',
  );
const of = (name: string): number => NAMES.indexOf(name);
const LEG = [of('thigh.L'), of('shin.L'), of('foot.L')] as const;
const ARM = [of('arm.L'), of('fore.L'), of('hand.L')] as const;

const place = (skeleton: Skeleton, j: number): vec3 =>
  vec3.fromValues(...(skeleton.world.subarray(j * 16 + 12, j * 16 + 15) as unknown as V));
const make = (): { skeleton: Skeleton; pose: Pose; limits: JointLimits } => ({
  skeleton: new Skeleton(JOINTS, new Float32Array(NAMES.length * 16)),
  pose: standing(),
  limits: LIMITS(),
});
const turnOf = (pose: Pose, j: number): number[] => [...pose.rotation.subarray(j * 4, j * 4 + 4)];

describe('a limb that reaches, with limits', () => {
  it('A KNEE THAT IS ASKED TO GO BACKWARDS GOES ITS OWN WAY, and the foot is where it was sent', () => {
    const [target, behind] = [vec3.fromValues(0.09, 0.4, 0.1), [0.09, 0.6, -5]];
    const free = make();
    expect(solveTwoBone(free.skeleton, free.pose, ...LEG, target, behind)).toBe(true);
    /* What it does without them: the shin is folded ahead of the thigh. */
    expect(free.limits.pastOf(LEG[1], free.pose.rotation, LEG[1] * 4)).toBeGreaterThan(40);

    const { skeleton, pose, limits } = make();
    expect(solveTwoBone(skeleton, pose, ...LEG, target, behind, { limits })).toBe(true);
    expect(vec3.distance(place(skeleton, LEG[2]), target)).toBeLessThan(1e-4);
    expect(limits.apply(pose)).toBe(0);
  });

  it('goes just where it goes without them, where that is a way a body has', () => {
    const [target, ahead] = [vec3.fromValues(0.12, 0.45, 0.2), [0.2, 0.6, 5]];
    const [free, kept] = [make(), make()];
    solveTwoBone(free.skeleton, free.pose, ...LEG, target, ahead);
    solveTwoBone(kept.skeleton, kept.pose, ...LEG, target, ahead, { limits: kept.limits });
    for (const j of LEG)
      expect(vec3.distance(place(free.skeleton, j), place(kept.skeleton, j))).toBeLessThan(1e-4);
  });

  it('WHEREVER A HAND IS SENT AND AN ELBOW IS ASKED FOR, what comes back is an arm', () => {
    let seed = 5;
    const some = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    let [there, sent] = [0, 0];
    for (let k = 0; k < 400; k += 1) {
      const { skeleton, pose, limits } = make();
      skeleton.applyPose(pose);
      const from = place(skeleton, ARM[0]);
      const to = vec3.fromValues(some() - 0.5, some() - 0.5, some() - 0.5);
      vec3.scaleAndAdd(to, from, vec3.normalize(to, to), 0.1 + some() * 0.38);
      const pole = [some() * 4 - 2, some() * 4 - 1, some() * 4 - 2];
      const reached = solveTwoBone(skeleton, pose, ...ARM, to, pole, { limits });
      expect(limits.apply(pose), `${[...to]} by ${pole}`).toBe(0);
      const off = vec3.distance(place(skeleton, ARM[2]), to);
      if (reached) expect(off).toBeLessThan(1e-3);
      else expect(off).toBeGreaterThan(5e-5);
      /* In front of the chest there is nowhere an arm does not get to. */
      if ((to[2] as number) > 0.1 && (to[0] as number) > 0) {
        sent += 1;
        there += reached ? 1 : 0;
      }
    }
    expect(sent).toBeGreaterThan(60);
    expect(there / sent).toBeGreaterThan(0.97);
  });

  it('an elbow is moved from where it is asked for by as little as it has to be', () => {
    /* A hand in front of the face with its elbow asked for straight over it and to the inside. */
    const { skeleton, pose, limits } = make();
    const [to, over] = [vec3.fromValues(0.1, 1.5, 0.35), [-3, 3, 0.1]];
    expect(solveTwoBone(skeleton, pose, ...ARM, to, over, { limits })).toBe(true);
    const free = make();
    solveTwoBone(free.skeleton, free.pose, ...ARM, to, over);
    const line = vec3.subtract(vec3.create(), to, place(skeleton, ARM[0]));
    vec3.normalize(line, line);
    /** How far round the line from the shoulder to the hand an elbow is, from where it is without limits, in degrees. */
    const round = (one: Skeleton): vec3 => {
      const out = vec3.subtract(vec3.create(), place(one, ARM[1]), place(one, ARM[0]));
      return vec3.normalize(out, vec3.scaleAndAdd(out, out, line, -vec3.dot(out, line)));
    };
    const [asked, got] = [round(free.skeleton), round(skeleton)];
    const swung =
      (Math.atan2(vec3.dot(vec3.cross(vec3.create(), asked, got), line), vec3.dot(asked, got)) *
        180) /
      Math.PI;
    expect(Math.abs(swung)).toBeGreaterThan(5);
    /* A tenth of a degree back toward where it was asked for, and it is somewhere no shoulder goes. */
    const back = quat.setAxisAngle(quat.create(), line, (-Math.sign(swung) * 0.1 * Math.PI) / 180);
    const own = quat.fromValues(...(turnOf(pose, ARM[0]) as [number, number, number, number]));
    expect(limits.pastOf(ARM[0], quat.multiply(own, back, own))).toBeGreaterThan(0);
  });

  it('A LEG THAT IS NEARLY STRAIGHT IS BENT AS KNEES ARE, though it may go a little the other way', () => {
    const { skeleton, pose, limits } = make();
    solveTwoBone(skeleton, pose, ...LEG, [0.09, 0.9 - 0.8195, 0], [0.09, 0.5, 5], { limits });
    skeleton.applyPose(pose);
    /* Its knee is ahead of the line from the hip to the ankle. */
    expect(place(skeleton, LEG[1])[2]).toBeGreaterThan(0.005);
    expect(limits.apply(pose)).toBe(0);
  });

  it('and a skeleton whose bones are scaled reaches as far as they are long', () => {
    const { skeleton, pose, limits } = make();
    pose.scale.set([1.5, 1.5, 1.5], LEG[0] * 3);
    pose.scale.set([0.8, 0.8, 0.8], LEG[1] * 3);
    const target = vec3.fromValues(0.12, 0.15, 0.25);
    expect(solveTwoBone(skeleton, pose, ...LEG, target, [0.1, 0.5, 5], { limits })).toBe(true);
    expect(vec3.distance(place(skeleton, LEG[2]), target)).toBeLessThan(1e-4);
  });

  it('and one that has no limits, or whose limits are off, goes as it did before there were any', () => {
    const [target, behind] = [vec3.fromValues(0.09, 0.4, 0.1), [0.09, 0.6, -5]];
    const [free, off] = [make(), make()];
    off.limits.setMode('off');
    solveTwoBone(free.skeleton, free.pose, ...LEG, target, behind);
    solveTwoBone(off.skeleton, off.pose, ...LEG, target, behind, { limits: off.limits });
    expect([...off.pose.rotation]).toEqual([...free.pose.rotation]);
  });
});

describe('how a limb reaches', () => {
  const [target, ahead] = [vec3.fromValues(0.12, 0.45, 0.2), [0.2, 0.6, 5]];

  it('IS DONE BY AS MUCH AS IS ASKED, from the pose it had to one that is there', () => {
    const before = turnOf(standing(), LEG[1]);
    const whole = make();
    solveTwoBone(whole.skeleton, whole.pose, ...LEG, target, ahead);
    const none = make();
    solveTwoBone(none.skeleton, none.pose, ...LEG, target, ahead, { weight: 0 });
    expect(turnOf(none.pose, LEG[1])).toEqual(before);
    const half = make();
    solveTwoBone(half.skeleton, half.pose, ...LEG, target, ahead, { weight: 0.5 });
    const angle = (pose: Pose): number =>
      2 * Math.acos(Math.abs(turnOf(pose, LEG[1])[3] as number));
    expect(angle(half.pose)).toBeCloseTo(angle(whole.pose) / 2, 4);
    /* And the skeleton is as the pose is. */
    const now = place(half.skeleton, LEG[2]);
    half.skeleton.applyPose(half.pose);
    expect(vec3.distance(now, place(half.skeleton, LEG[2]))).toBeLessThan(1e-6);
  });

  it('turns what is at its end as it is told to be in the world, wherever the limb came from', () => {
    const { skeleton, pose } = make();
    const flat = quat.setAxisAngle(quat.create(), [0, 1, 0], 0.3);
    solveTwoBone(skeleton, pose, ...LEG, target, ahead, { tipTurn: flat });
    const m = skeleton.world.subarray(LEG[2] * 16);
    /* Its own up is the world's, and it points 0.3 to its left. */
    expect(m[5]).toBeCloseTo(1, 5);
    expect(Math.atan2(m[8] as number, m[10] as number)).toBeCloseTo(0.3, 5);
  });

  it('and no farther than it goes, where it has limits', () => {
    const { skeleton, pose, limits } = make();
    /* A sole that is to be upside down. */
    const over = quat.setAxisAngle(quat.create(), [0, 0, 1], Math.PI * 0.9);
    solveTwoBone(skeleton, pose, ...LEG, target, ahead, { tipTurn: over, limits });
    expect(limits.pastOf(LEG[2], over)).toBeGreaterThan(90);
    expect(limits.apply(pose)).toBe(0);
  });

  it('SLOWS TOWARD ITS FULL LENGTH and does not snap straight, where it is told to', () => {
    const lengths = [0.6, 0.72, 0.76, 0.79, 0.82, 0.86, 0.95, 1.4].map((far) => {
      const { skeleton, pose } = make();
      const to = [0.09, 0.9 - far, 0];
      solveTwoBone(skeleton, pose, ...LEG, to, [0.09, 0.5, 5], { ease: 0.1 });
      return vec3.distance(place(skeleton, LEG[0]), place(skeleton, LEG[2]));
    });
    /* Untouched up to nine tenths of 0.82; after that 0.738 + 0.082 (1 - exp(-(far - 0.738) / 0.082)). */
    expect(lengths[0]).toBeCloseTo(0.6, 4);
    expect(lengths[1]).toBeCloseTo(0.72, 4);
    expect(lengths[4]).toBeCloseTo(0.738 + 0.082 * (1 - Math.exp(-1)), 4);
    lengths.forEach((one, i) => {
      expect(one).toBeLessThan(0.82);
      if (i > 0) expect(one).toBeGreaterThan(lengths[i - 1] as number);
    });
  });

  it('IS READ BACK FROM A POSE AS A TARGET AND A POLE THAT GIVE IT AGAIN', () => {
    const { skeleton, pose } = make();
    solveTwoBone(skeleton, pose, ...LEG, target, ahead);
    const [to, pole] = [vec3.create(), vec3.create()];
    expect(readTwoBone(skeleton, ...LEG, to, pole)).toBe(true);
    expect(vec3.distance(to, target)).toBeLessThan(1e-4);
    const again = make();
    solveTwoBone(again.skeleton, again.pose, ...LEG, to, pole);
    for (const j of LEG)
      expect(vec3.distance(place(skeleton, j), place(again.skeleton, j))).toBeLessThan(1e-4);
    /* A straight one lies in no plane, and says so. */
    const straight = make();
    straight.skeleton.applyPose(straight.pose);
    expect(readTwoBone(straight.skeleton, ...LEG, to, pole)).toBe(false);
  });
});
