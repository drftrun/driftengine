/** A body that is alive: feet that stand, limbs that weigh something and a head that looks, over poses that know nothing of it. */
import type { Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { blendPoses } from '../blend.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import { AwakeHead } from './awakeHead.ts';
import { LIMBS, LimbWeight } from './limbWeight.ts';
import { places, standIn, turns } from './standing.ts';
import type { PersonJoints } from './standing.ts';
import { SteadyFeet } from './steadyFeet.ts';

type V = [number, number, number];
type Q = [number, number, number, number];

/* Somebody of a metre and seventy, standing as they were built: their legs a hair bent, so that a knee has a way to go. */
const BUILT: readonly (readonly [string, string | null, V])[] = [
  ['hips', null, [0, 0.9, 0]],
  ['chest', 'hips', [0, 1.2, 0]],
  ['neck', 'chest', [0, 1.4, 0]],
  ['head', 'neck', [0, 1.5, 0.01]],
  ...(
    [
      ['left', 1],
      ['right', -1],
    ] as const
  ).flatMap(([side, s]): [string, string, V][] => [
    [`${side}UpperArm`, 'chest', [0.18 * s, 1.35, 0]],
    [`${side}Forearm`, `${side}UpperArm`, [0.26 * s, 1.12, 0]],
    [`${side}Hand`, `${side}Forearm`, [0.3 * s, 0.88, 0.05]],
    [`${side}Thigh`, 'hips', [0.1 * s, 0.86, 0]],
    [`${side}Shin`, `${side}Thigh`, [0.11 * s, 0.47, 0.05]],
    [`${side}Foot`, `${side}Shin`, [0.11 * s, 0.08, 0]],
    [`${side}Toe`, `${side}Foot`, [0.11 * s, 0.025, 0.13]],
  ]),
];
const NAMES = BUILT.map(([name]) => name);
const JOINTS: readonly Joint[] = BUILT.map(([name, up]) => ({
  name,
  parent: up === null ? -1 : NAMES.indexOf(up),
}));
const side = (name: 'left' | 'right') => ({
  upperArm: `${name}UpperArm`,
  forearm: `${name}Forearm`,
  hand: `${name}Hand`,
  thigh: `${name}Thigh`,
  shin: `${name}Shin`,
  foot: `${name}Foot`,
  toe: `${name}Toe`,
});
const PARTS: PersonJoints = {
  neck: 'neck',
  head: 'head',
  left: side('left'),
  right: side('right'),
};
const of = (name: string): number => NAMES.indexOf(name);

function standing(): Pose {
  const pose = createPose(JOINTS.length);
  BUILT.forEach(([, up, at], j) => {
    const from = up === null ? [0, 0, 0] : (BUILT[of(up)] as (typeof BUILT)[number])[2];
    for (let c = 0; c < 3; c += 1)
      pose.translation[j * 3 + c] = (at[c] as number) - (from[c] as number);
  });
  return pose;
}
const about = ([x, y, z]: V, by: number): Q => {
  const s = Math.sin(by / 2);
  return [x * s, y * s, z * s, Math.cos(by / 2)];
};
const turned = (pose: Pose, name: string, q: Q): Pose => (pose.rotation.set(q, of(name) * 4), pose);
/** Where a body is: turned to its left by so much, at a place over the ground. */
const at = (x: number, z: number, yaw: number, y = 0): number[] => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1];
};
const seenAt = (pose: Pose, m: readonly number[], name: string): V => {
  standIn(JOINTS, pose);
  const p = [0, 1, 2].map((c) => places[of(name) * 3 + c] as number) as V;
  return [0, 1, 2].map(
    (r) =>
      (m[r] as number) * p[0] +
      (m[4 + r] as number) * p[1] +
      (m[8 + r] as number) * p[2] +
      (m[12 + r] as number),
  ) as V;
};
const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const over = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
const copy = (pose: Pose): Pose => ({
  translation: pose.translation.slice(),
  rotation: pose.rotation.slice(),
  scale: pose.scale.slice(),
});
const FRAME = 1 / 60;
const STANDS = { on: true, left: 0, told: null } as const;

describe('feet', () => {
  it('STAY WHERE THEY STAND WHILE A BODY TURNS AND SHIFTS OVER THEM, on bones as long as they were', () => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    const first = seenAt(standing(), at(0, 0, 0), 'leftToe');
    for (let f = 0; f <= 20; f += 1) {
      const where = at(0.03 * (f / 20), -0.02 * (f / 20), 0.25 * (f / 20));
      const pose = standing();
      feet.step(pose, where, FRAME, STANDS);
      expect(far(seenAt(pose, where, 'leftToe'), first)).toBeLessThan(0.002);
      for (const [a, b] of [
        ['leftThigh', 'leftShin'],
        ['leftShin', 'leftFoot'],
        ['leftFoot', 'leftToe'],
      ] as const)
        expect(far(seenAt(pose, where, a), seenAt(pose, where, b))).toBeCloseTo(
          far(seenAt(standing(), where, a), seenAt(standing(), where, b)),
          5,
        );
    }
  });

  it('NEVER SLIDE: one the body has left too far behind is picked up and put down again', () => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    let [was, steps]: [V | null, number] = [null, 0];
    for (let f = 0; f <= 90; f += 1) {
      const where = at(0, 0, Math.min(1, f / 60) * Math.PI);
      const pose = standing();
      feet.step(pose, where, FRAME, STANDS);
      /* One at a time, or it would be a hop. */
      const high = ['leftToe', 'rightToe'].filter((one) => seenAt(pose, where, one)[1] > 0.03);
      expect(high.length).toBeLessThan(2);
      const now = seenAt(pose, where, 'rightToe');
      const up = now[1] - 0.025;
      if (was !== null && over(now, was) > 0.006) {
        expect(Math.max(up, was[1] - 0.025)).toBeGreaterThan(0.003);
        steps += 1;
      }
      was = now;
    }
    expect(steps).toBeGreaterThan(10);
    /* And stands at last where it would have by itself. */
    expect(
      over(was as unknown as V, seenAt(standing(), at(0, 0, Math.PI), 'rightToe')),
    ).toBeLessThan(0.1);
  });

  it('a foot of somebody who walks is held to the ground it comes down on, where their pace is not quite the ground’s', () => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    /* A leg that goes back along the floor and comes home over it, a step in half a second, a tenth slower than the body goes. */
    const walk = (t: number): Pose => {
      const pose = standing();
      const part = (t * 2) % 1;
      const swing = part < 0.6 ? 0.36 - part * 1.2 : -0.36 + (part - 0.6) * 1.8;
      turned(pose, 'leftThigh', about([1, 0, 0], -swing));
      turned(pose, 'leftFoot', about([1, 0, 0], swing));
      const high = part < 0.6 ? 0 : Math.sin(((part - 0.6) / 0.4) * Math.PI) * 0.6;
      turned(pose, 'leftShin', about([1, 0, 0], high));
      /* The hips as high as that leg has them while it stands. */
      standIn(JOINTS, pose);
      if (part < 0.6)
        pose.translation[1] =
          (pose.translation[1] as number) + 0.025 - (places[of('leftToe') * 3 + 1] as number);
      return pose;
    };
    const slid = (steady: boolean): number => {
      let [worst, was, stood]: [number, V | null, number] = [0, null, 0];
      for (let f = 0; f < 120; f += 1) {
        const t = f / 60;
        const where = at(0, t * 2.1, 0);
        const pose = walk(t);
        const part = (t * 2) % 1;
        if (steady) feet.step(pose, where, FRAME, STANDS);
        const now = seenAt(pose, where, 'leftToe');
        stood = part < 0.5 ? stood + 1 : 0;
        if (stood > 6 && was !== null) worst = Math.max(worst, over(now, was));
        was = now;
      }
      return worst;
    };
    expect(slid(false)).toBeGreaterThan(0.003);
    expect(slid(true)).toBeLessThan(0.0005);
  });

  /** Down on both knees by so much, in radians, or up on straight legs, with the balls of the feet where they were built. */
  const bent = (by: number): Pose => {
    const pose = standing();
    for (const one of ['left', 'right'] as const) {
      turned(pose, `${one}Thigh`, about([1, 0, 0], -by));
      turned(pose, `${one}Shin`, about([1, 0, 0], by * 2));
      turned(pose, `${one}Foot`, about([1, 0, 0], -by));
    }
    const [, y, z] = seenAt(pose, at(0, 0, 0), 'leftToe');
    pose.translation[1] = (pose.translation[1] as number) + 0.025 - y;
    pose.translation[2] = (pose.translation[2] as number) + 0.13 - z;
    return pose;
  };

  it('GO FROM ONE MOVEMENT TO THE NEXT BY THEIR PLACE, and not through the floor on the way', () => {
    const [low, tall] = [bent(1), standing()];
    /* Turns and hips that fade each by itself take a foot that stands in one place in both somewhere else between them. */
    const strays = (steady: boolean): { far: number; deep: number } => {
      const feet = new SteadyFeet(JOINTS, PARTS, standing());
      const out = { far: 0, deep: 0 };
      for (let f = 0; f < 40; f += 1) {
        const left = Math.max(0, 1 - Math.max(0, f - 10) / 12);
        const mixed = f >= 10 && left > 0;
        const pose = copy(f < 10 ? low : tall);
        if (mixed) blendPoses(tall, low, left, pose);
        if (f === 10) feet.begin();
        if (steady)
          feet.step(pose, at(0, 0, 0), FRAME, { on: true, left, told: mixed ? tall : null });
        const ball = seenAt(pose, at(0, 0, 0), 'leftToe');
        out.far = Math.max(out.far, over(ball, [0.11, 0, 0.13]));
        out.deep = Math.max(out.deep, 0.025 - ball[1]);
      }
      return out;
    };
    expect(strays(false).deep).toBeGreaterThan(0.02);
    expect(strays(true).far).toBeLessThan(0.001);
    expect(strays(true).deep).toBeLessThan(0.005);
  });

  it('a foot the next movement has somewhere else steps there, and is not dragged', () => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    /* Half a step back, and from there into standing. */
    const back = turned(standing(), 'leftThigh', about([1, 0, 0], 0.25));
    const told = standing();
    let [was, stepped]: [V | null, number] = [null, 0];
    for (let f = 0; f < 60; f += 1) {
      const left = Math.max(0, 1 - Math.max(0, f - 5) / 12);
      const mixed = f >= 5 && left > 0;
      const pose = copy(f < 5 ? back : told);
      if (mixed) blendPoses(told, back, left, pose);
      if (f === 5) feet.begin();
      feet.step(pose, at(0, 0, 0), FRAME, { on: true, left, told: mixed ? told : null });
      const now = seenAt(pose, at(0, 0, 0), 'leftToe');
      if (was !== null && over(now, was) > 0.008) {
        expect(Math.max(now[1], was[1])).toBeGreaterThan(0.03);
        stepped += over(now, was);
      }
      was = now;
    }
    expect(stepped).toBeGreaterThan(0.1);
    expect(far(was as unknown as V, seenAt(told, at(0, 0, 0), 'leftToe'))).toBeLessThan(0.1);
  });

  /** Where a ball goes as one pose becomes another in twelve frames, with steady feet or as the turns have it. */
  const path = (from: Pose, to: Pose, steady: boolean): V[] => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    return Array.from({ length: 18 }, (_, f) => {
      const left = Math.max(0, 1 - Math.max(0, f - 5) / 12);
      const mixed = f >= 5 && left > 0;
      const pose = copy(f < 5 ? from : to);
      if (mixed) blendPoses(to, from, left, pose);
      if (f === 5) feet.begin();
      if (steady) feet.step(pose, at(0, 0, 0), FRAME, { on: true, left, told: mixed ? to : null });
      return seenAt(pose, at(0, 0, 0), 'leftToe');
    }).slice(5);
  };
  it('a foot in the air comes down straight to its place, and one far up swings down on its leg, over the floor', () => {
    const near = standing();
    turned(near, 'leftThigh', about([1, 0, 0], -0.5));
    turned(near, 'leftShin', about([1, 0, 0], 0.9));
    const [from, to] = [
      seenAt(near, at(0, 0, 0), 'leftToe'),
      seenAt(standing(), at(0, 0, 0), 'leftToe'),
    ];
    path(near, standing(), true).forEach((ball, f) => {
      if (ball[1] < 0.045) return;
      expect(
        far(ball, from.map((x, c) => x + ((to[c] as number) - x) * (f / 12)) as V),
      ).toBeLessThan(0.002);
    });
    /* A kick, and then down low: hips that drop faster than a knee folds take the foot under. */
    const kick = turned(standing(), 'leftThigh', about([1, 0, 0], -1.2));
    const down = (steady: boolean): number[] =>
      path(kick, bent(1.5), steady).map((ball) => ball[1]);
    expect(Math.min(...down(false))).toBeLessThan(0);
    const heights = down(true);
    expect(Math.min(...heights)).toBeGreaterThan(0.02);
    /* All the way down and once: not caught on the way, let go and picked up again. */
    expect(heights[heights.length - 1]).toBeCloseTo(0.025, 2);
    heights.slice(1).forEach((y, f) => expect(y).toBeLessThan((heights[f] as number) + 0.004));
  });

  it('a leg that is out straight lifts its heel before its foot', () => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    const tall = bent(-0.1275);
    const first = seenAt(tall, at(0, 0, 0), 'leftToe');
    const heel = seenAt(tall, at(0, 0, 0), 'leftFoot')[1];
    let pose = tall;
    const where = at(0, 0.06, 0);
    for (let f = 0; f <= 12; f += 1) {
      pose = copy(tall);
      feet.step(pose, at(0, 0.06 * (f / 12), 0), FRAME, STANDS);
    }
    expect(far(seenAt(pose, where, 'leftToe'), first)).toBeLessThan(0.002);
    expect(seenAt(pose, where, 'leftFoot')[1]).toBeGreaterThan(heel + 0.001);
  });

  it('ARE WHERE THE MOVEMENT HAS THEM TO THE LAST BIT where nothing is off, and where they are not asked', () => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    const told = standing();
    for (let f = 0; f < 5; f += 1) {
      const pose = copy(told);
      expect(feet.step(pose, at(3, 1, 0.4), FRAME, STANDS)).toBe(false);
      expect(pose.rotation).toEqual(told.rotation);
    }
    for (let f = 0; f < 5; f += 1) {
      const pose = copy(told);
      feet.step(pose, at(3 + f * 0.05, 1, 0.4 + f * 0.1), FRAME, {
        on: false,
        left: 0,
        told: null,
      });
      expect(pose.rotation).toEqual(told.rotation);
    }
    /* Put somewhere else altogether, they come along at once. */
    const pose = copy(told);
    feet.step(pose, at(40, 1, 2), FRAME, STANDS);
    expect(pose.rotation).toEqual(told.rotation);
  });

  it('hang on a leg, and say so where a skeleton has something between', () => {
    const joints = JOINTS.map((one) => ({ ...one }));
    (joints[of('leftFoot')] as { parent: number }).parent = of('leftThigh');
    expect(() => new SteadyFeet(joints, PARTS, standing())).toThrow('does not hang from leftShin');
    expect(
      () => new SteadyFeet(JOINTS, { ...PARTS, left: { ...PARTS.left, toe: 'toes' } }, standing()),
    ).toThrow('no joint of this skeleton is "toes"');
  });
});

describe('weight', () => {
  /** How far the forearm is from where it is told to be, in radians, frame by frame, as a body turns a quarter and stops. */
  const lag = (
    rate: number,
    how: { amount?: number; loose?: number; firm?: number } = {},
    seconds = 2,
  ): number[] => {
    const weight = new LimbWeight(JOINTS, PARTS);
    const out: number[] = [];
    for (let f = 0; f <= seconds * rate; f += 1) {
      const yaw = Math.min(1, f / rate / 0.2) * (Math.PI / 2);
      const pose = standing();
      weight.step(pose, at(0, 0, yaw), 1 / rate, { amount: 1, loose: 0, firm: 0, ...how });
      standIn(JOINTS, pose);
      const o = of('leftForearm') * 4;
      out.push(2 * Math.atan2(turns[o + 1] as number, turns[o + 3] as number));
    }
    return out;
  };

  it('LEAVES AN ARM BEHIND A BODY THAT TURNS, brings it on past as the body stops, and home', () => {
    const seen = lag(60);
    expect(Math.min(...seen.slice(0, 14))).toBeLessThan(-0.03);
    expect(Math.abs(seen[seen.length - 1] as number)).toBeLessThan(1e-4);
    /* A body that has let go of itself leaves them farther behind, and they are longer about it. */
    const slack = lag(60, { loose: 1 });
    expect(Math.min(...slack)).toBeLessThan(Math.min(...seen) * 1.5);
    expect(Math.max(...slack)).toBeGreaterThan(0.05);
  });

  it('IS THE SAME HOWEVER MANY PICTURES A SECOND THERE ARE, and never shakes between two of them', () => {
    const [slow, fast] = [lag(60), lag(240)];
    for (let f = 0; f < slow.length; f += 1)
      expect(Math.abs((slow[f] as number) - (fast[f * 4] as number))).toBeLessThan(0.006);
    /* While the body turns evenly the arm falls behind evenly: no picture of it goes back on the one before. */
    const still = lag(144, {}, 0.1);
    for (let f = 2; f < still.length; f += 1)
      expect(still[f] as number).toBeLessThanOrEqual((still[f - 1] as number) + 1e-9);
  });

  it('of a limb that is firm is none, and an amount of none leaves a pose to the last bit', () => {
    expect(Math.min(...lag(60, { firm: LIMBS.leftArm }))).toBeGreaterThan(-0.002);
    const weight = new LimbWeight(JOINTS, PARTS);
    const told = turned(standing(), 'chest', about([0, 1, 0], 0.4));
    for (let f = 0; f < 4; f += 1) {
      const pose = copy(told);
      expect(weight.step(pose, at(f, 0, f), FRAME, { amount: 0, loose: 1, firm: 0 })).toBe(false);
      expect(pose.rotation).toEqual(told.rotation);
    }
  });
});

describe('a head', () => {
  const looks = (to: V | null, how: { awake?: number; follows?: number } = {}, lies = false): V => {
    const head = new AwakeHead(JOINTS, PARTS, 1);
    const pose = standing();
    for (let f = 0; f < 120; f += 1) {
      pose.rotation.set(standing().rotation);
      if (lies) turned(pose, 'hips', about([1, 0, 0], -Math.PI / 2));
      head.step(pose, at(2, 3, 0.5), FRAME, { awake: 0, follows: 1, to, ...how });
    }
    standIn(JOINTS, pose);
    const o = of('head') * 4;
    const [x, y, z, w] = [0, 1, 2, 3].map((c) => turns[o + c] as number) as Q;
    /* Which way its face is, from the body: to the left, up, ahead. */
    return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
  };
  /** A place so far to the left of them, up and ahead, in the world. */
  const beside = (left: number, up: number, ahead: number): V => {
    const [c, s] = [Math.cos(0.5), Math.sin(0.5)];
    return [2 + c * left + s * ahead, 1.5 + up, 3 - s * left + c * ahead];
  };

  it('GOES AFTER WHOEVER IT LOOKS AT, to either side, up and down, as far as a neck does and no farther', () => {
    expect(looks(beside(1.5, 0, 3))[0]).toBeGreaterThan(0.12);
    expect(looks(beside(-1.5, 0, 3))[0]).toBeLessThan(-0.12);
    expect(looks(beside(0, 2, 3))[1]).toBeGreaterThan(0.12);
    expect(looks(beside(0, -2, 3))[1]).toBeLessThan(-0.12);
    expect(Math.asin(looks(beside(9, 0, 4))[0])).toBeLessThan(14 * (Math.PI / 180));
    /* Not whoever is behind it, nor when it lies there. */
    expect(Math.abs(looks(beside(1, 0, -3))[0])).toBeLessThan(1e-3);
    expect(far(looks(beside(1.5, 0, 3), {}, true), looks(null, {}, true))).toBeLessThan(1e-3);
  });

  it('IS NEVER QUITE STILL WHILE IT IS AWAKE, and is left to the last bit once it is not', () => {
    const head = new AwakeHead(JOINTS, PARTS, 3);
    const told = standing();
    let [least, most] = [1, -1];
    for (let f = 0; f < 600; f += 1) {
      const pose = copy(told);
      expect(head.step(pose, at(0, 0, 0), FRAME, { awake: 1, follows: 0, to: null })).toBe(true);
      const turn = 2 * Math.asin(pose.rotation[of('neck') * 4 + 1] as number);
      least = Math.min(least, turn);
      most = Math.max(most, turn);
    }
    expect(most - least).toBeGreaterThan(0.04);
    expect(most - least).toBeLessThan(0.16);
    let pose = copy(told);
    for (let f = 0; f < 240; f += 1) {
      pose = copy(told);
      head.step(pose, at(0, 0, 0), FRAME, { awake: 0, follows: 0, to: null });
    }
    expect(pose.rotation).toEqual(told.rotation);
  });
});

it('THE SAME BODY ON THE SAME FRAMES IS ALIVE IN THE SAME WAY, to the last bit', () => {
  const run = (): Float32Array => {
    const feet = new SteadyFeet(JOINTS, PARTS, standing());
    const weight = new LimbWeight(JOINTS, PARTS);
    const head = new AwakeHead(JOINTS, PARTS, 5);
    let pose = standing();
    for (let f = 0; f < 90; f += 1) {
      pose = standing();
      const where = at(Math.sin(f / 9) * 0.3, f * 0.01, Math.sin(f / 14));
      const dt = f % 3 === 0 ? 1 / 50 : 1 / 70;
      feet.step(pose, where, dt, STANDS);
      weight.step(pose, where, dt, { amount: 1, loose: f > 40 ? 0.6 : 0, firm: 0 });
      head.step(pose, where, dt, { awake: 1, follows: 1, to: [2, 1.6, 4] });
    }
    return pose.rotation;
  };
  expect(run()).toEqual(run());
});
