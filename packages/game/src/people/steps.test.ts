import { PersonBody, Skeleton, createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';
import type { JointName } from './rig.ts';

type Place = readonly [number, number, number];
const far = (a: Place, b: Place): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How near two bones come to each other. */
const between = (a: Place, b: Place, c: Place, d: Place): number => {
  const on = (p: Place, q: Place, t: number): Place => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
    p[2] + (q[2] - p[2]) * t,
  ];
  let near = Infinity;
  for (let i = 0; i <= 6; i += 1)
    for (let j = 0; j <= 6; j += 1) near = Math.min(near, far(on(a, b, i / 6), on(c, d, j / 6)));
  return near;
};

interface Way {
  readonly motion: 'walk' | 'run' | 'stand';
  /** Metres and strides a second, and how fast they turn at each moment, in radians. */
  readonly speed: number;
  readonly pace: number;
  readonly turns?: (seconds: number) => number;
}
/** So far round within so long, from `at`. */
const round =
  (at: number, long: number, by: number) =>
  (t: number): number =>
    t > at && t < at + long ? by / long : 0;
const WAYS: Readonly<Record<string, Way>> = {
  'walk on': { motion: 'walk', speed: 0.8, pace: 0.78 },
  'walk and turn about': {
    motion: 'walk',
    speed: 0.8,
    pace: 0.78,
    turns: round(0.8, 0.5, Math.PI),
  },
  'walk round a corner to their left': {
    motion: 'walk',
    speed: 0.8,
    pace: 0.78,
    turns: round(0.8, 0.3, 1.57),
  },
  'walk round a corner to their right': {
    motion: 'walk',
    speed: 0.8,
    pace: 0.78,
    turns: round(0.8, 0.3, -1.57),
  },
  'walk in a circle': { motion: 'walk', speed: 0.8, pace: 0.78, turns: () => 1.4 },
  'creep about': { motion: 'walk', speed: 0.3, pace: 0.4, turns: (t) => Math.sin(t * 2) * 1.2 },
  'run round a corner': { motion: 'run', speed: 2.6, pace: 0.65, turns: round(0.8, 0.3, 1.57) },
  'run and turn about': { motion: 'run', speed: 2.6, pace: 0.65, turns: round(0.8, 0.5, Math.PI) },
  'turn where they stand': { motion: 'stand', speed: 0, pace: 1, turns: round(0.5, 1, 3) },
};

/** One of those out of a stand, from one of eight moments of it: for how long their legs are in each other, how far a foot that is down goes, and how far one goes back at once. */
function played({ motion, speed, pace, turns = () => 0 }: Way, moment: number) {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, {
    person: PERSON_PARTS,
    rest: restOfRig(rig),
    seed: moment,
  });
  const placed = createPlaced(createPose(JOINTS.length));
  const m = new Float32Array(16);
  const out = { crossed: 0, slid: 0, back: 0 };
  let [x, z, yaw, crossed] = [0, 0, 0, 0];
  const stood: (Place | null)[] = [null, null];
  let was: readonly Place[] | null = null;
  for (let k = 0; k < 150; k += 1) {
    const t = k / 60;
    const goes = t > 0.35;
    if (goes) {
      yaw += turns(t) / 60;
      x += (Math.sin(yaw) * speed) / 60;
      z += (Math.cos(yaw) * speed) / 60;
    }
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    m.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, 0, z, 1]);
    if (goes)
      playMotion(rig, motion, (t + moment / 8 / pace) * (motion === 'stand' ? 1 : pace), placed);
    else playMotion(rig, 'stand', t, placed);
    if (k === 21) person.begins({ seconds: 0.2 });
    person.pose.translation.set(placed.pose.translation);
    person.pose.rotation.set(placed.pose.rotation);
    person.show(m, 1 / 60, { stands: true });
    const at = (name: JointName): Place => {
      const o = indexOf(name) * 16 + 12;
      const [a, b, d] = [0, 1, 2].map((i) => skeleton.world[o + i] as number) as [
        number,
        number,
        number,
      ];
      return [a * c + d * s + x, b, d * c - a * s + z];
    };
    const near = Math.min(
      between(at('leftLowerLeg'), at('leftFoot'), at('rightLowerLeg'), at('rightFoot')),
      between(at('leftFoot'), at('leftToe'), at('rightFoot'), at('rightToe')) + 0.02,
    );
    crossed = near < 0.095 ? crossed + 1 : 0;
    out.crossed = Math.max(out.crossed, crossed);
    const now = [at('leftToe'), at('rightToe')];
    now.forEach((foot, i) => {
      const before = stood[i] ?? null;
      stood[i] = foot[1] < 0.03 ? (before ?? foot) : null;
      if (before !== null && foot[1] < 0.03)
        out.slid = Math.max(out.slid, Math.hypot(foot[0] - before[0], foot[2] - before[2]));
      const last = was?.[i];
      /* As it rises. One that comes down goes back a little over the ground in everybody's stride. */
      if (last === undefined || foot[1] <= last[1] + 0.001) return;
      if (k < 32 || speed === 0 || [0, 0.2, 0.4, 0.6].some((ago) => turns(t - ago) !== 0)) return;
      out.back = Math.max(out.back, -((foot[0] - last[0]) * s + (foot[2] - last[2]) * c));
    });
    was = now;
  }
  return out;
}
const { rig } = figureOf(personLook({}));

describe('the feet of somebody of ours, from any moment of their stride', () => {
  for (const [name, way] of Object.entries(WAYS))
    it(`${name.toUpperCase()}: no leg in the other, no foot that slides, and none that goes back as it is picked up`, () => {
      for (let moment = 0; moment < 8; moment += 1) {
        const { crossed, slid, back } = played(way, moment);
        expect(crossed, `crossed, from ${moment}`).toBeLessThan(2);
        /* A runner's goes on a little as it comes down. */
        expect(slid, `slides, from ${moment}`).toBeLessThan(way.motion === 'run' ? 0.06 : 0.02);
        expect(back, `goes back, from ${moment}`).toBeLessThan(0.008);
      }
    });
});
