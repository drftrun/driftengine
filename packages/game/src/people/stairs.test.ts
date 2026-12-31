/** One of the people made here on stairs, up and down and at several paces, watched as they are drawn. Nothing of it is seen on flat ground, and in a still picture of it neither. */
import {
  FigureWatch,
  PersonBody,
  Skeleton,
  SteadyFeet,
  createPose,
  unevenPictures,
} from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { playGait } from './gait.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig, mesh } = figureOf(personLook({}));
const rest = restOfRig(rig);
const WALK = motionNamed('walk')?.seconds ?? 1;
/** As fast as the engine's own walk goes over the ground by itself. */
const PACE = 1.25;

/** Five seconds of somebody who walks onto stairs a metre ahead, put up each step as a character is, their legs as fast as the ground. What is wrong with how they are drawn, and how far each ankle is from where the walk has it while its foot hangs. */
function climbs(rise: number, tread: number, speed: number): { says: string[]; ankles: number[] } {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const ground = (_: number, z: number): number =>
    rise * Math.max(0, Math.floor((z - 1) / tread) + 1);
  const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, {
    ground,
    /* A sole comes down on its heel and leaves by its toes, and the ball of it is off the step meanwhile. */
    lets: {
      floats: Infinity,
      slides: Infinity,
      sinks: Infinity,
      /* The hardest blow there is has forty, and a knee that goes up two stairs a second a little more. It was two hundred and forty-five. */
      leaps: 60,
    },
  });
  const told = createPlaced(createPose(JOINTS.length));
  const ankles: number[] = [];
  let y = 0;
  for (let f = 0; f < 300; f += 1) {
    const z = (f / 60) * speed;
    y += (ground(0, z) - y) * 0.25;
    playMotion(rig, 'walk', ((f / 60) * (speed / PACE)) % WALK, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1];
    person.show(at, 1 / 60, { stands: true, ground });
    watch.see(person.pose, at, 1 / 60, { stands: true, told: told.pose });
    for (const side of ['left', 'right'] as const) {
      /* While it passes under them, by where the walk itself has it: behind that it leaves the ground and ahead of it it is laid flat for the next step. */
      const passes =
        (told.at[indexOf(`${side}Toe`) * 3 + 2] as number) +
        (told.at[indexOf(`${side}Foot`) * 3 + 2] as number);
      const isUp = (told.at[indexOf(`${side}Toe`) * 3 + 1] as number) > 0.045;
      if (z < 1.5 || !isUp || passes < -0.5 || passes > 0.2) continue;
      const j = indexOf(`${side}Foot`) * 4;
      const bent = (r: ArrayLike<number>): number =>
        (2 * Math.atan2(r[j] as number, r[j + 3] as number) * 180) / Math.PI;
      ankles.push(bent(person.pose.rotation) - bent(told.pose.rotation));
    }
  }
  return { says: watch.found().map(({ says }) => says), ankles: ankles.sort((a, b) => a - b) };
}

describe('somebody on stairs', () => {
  it.each([
    ['up', 0.17, 0.3, 0.75],
    ['up', 0.17, 0.3, 1],
    ['up', 0.17, 0.3, 1.25],
    ['up low ones', 0.12, 0.35, 0.75],
    ['up low ones', 0.12, 0.35, 1.25],
    ['down', -0.17, 0.3, 0.75],
    ['down', -0.17, 0.3, 1],
    ['down', -0.17, 0.3, 1.25],
    ['down low ones', -0.12, 0.35, 0.75],
  ])(
    'GOES %s WITHOUT A KNEE OR A FOOT THAT IS SOMEWHERE ELSE IN THE NEXT PICTURE: %f by %f metres at %f a second',
    (_, rise, tread, speed) => {
      expect(climbs(rise, tread, speed).says).toEqual([]);
    },
  );

  it('HAS NO TOE THROWN UP BY THE EDGE OF A STEP, in shoes that are kept out of the stone', () => {
    const [rise, tread, speed] = [0.17, 0.3, 0.8];
    const top = rise * 6;
    const ground = (_: number, z: number): number =>
      z < 0 ? 0 : Math.min(top, Math.ceil(z / tread + 1e-6) * rise);
    let worst = 0;
    for (const phase of [0, 0.25, 0.5, 0.75]) {
      const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
      const person = new PersonBody(skeleton, {
        person: PERSON_PARTS,
        rest,
        skin: { meshes: [mesh], inverseBind: rig.inverseBind },
      });
      const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, { ground });
      const told = createPlaced(createPose(JOINTS.length));
      for (let f = 0; f < 180; f += 1) {
        const z = (f / 60) * speed - 0.6;
        /* Along the line of the edges, as whoever moves a character up a stair has it. */
        const y = Math.max(0, Math.min(top, (z / tread + 0.5) * rise));
        playMotion(rig, 'walk', (f / 60) * 0.8 + phase, told);
        person.pose.translation.set(told.pose.translation);
        person.pose.rotation.set(told.pose.rotation);
        person.pose.scale.set(told.pose.scale);
        const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1];
        person.show(at, 1 / 60, { stands: true, ground });
        watch.see(person.pose, at, 1 / 60, { stands: true });
      }
      for (const { kind, name, much } of watch.found())
        if (kind === 'leaps' && name.endsWith('Toe')) worst = Math.max(worst, much);
    }
    /* It was a hundred and fifty-eight millimetres. */
    expect(worst).toBeLessThan(60);
  });

  it('HAS EACH FOOT OVER THE SAME GROUND AS ON THE LEVEL: being lifted by a step is no pace of a foot’s own', () => {
    const goes = (rise: number): number[] => {
      const feet = new SteadyFeet(SKELETON_JOINTS, PERSON_PARTS, rest);
      const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
      const told = createPlaced(createPose(JOINTS.length));
      let y = 0;
      return Array.from({ length: 300 }, (_, f) => {
        const z = (f / 60) * 0.75;
        y += (rise * Math.max(0, Math.floor((z - 1) / 0.3) + 1) - y) * 0.25;
        playMotion(rig, 'walk', ((f / 60) * 0.6) % WALK, told);
        const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1];
        feet.step(told.pose, at, 1 / 60, { on: true, left: 0, told: null });
        skeleton.applyPose(told.pose);
        return (skeleton.world[indexOf('rightToe') * 16 + 14] as number) + z;
      });
    };
    const level = goes(0);
    const off = goes(0.17).map((one, f) => Math.abs(one - (level[f] as number)));
    expect(Math.max(...off)).toBeLessThan(0.002);
  });

  it('HAS A BOOT HANG FROM ITS SHIN WHILE IT IS IN THE AIR, and its toes not pulled up all the way', () => {
    for (const rise of [0.17, -0.17]) {
      const { ankles } = climbs(rise, 0.3, 0.75);
      expect(ankles.length).toBeGreaterThan(30);
      expect(Math.abs(ankles[ankles.length >> 1] as number), `${rise}`).toBeLessThan(8);
    }
  });
});

describe('somebody whose clip and whose body do not agree', () => {
  const RUN = motionNamed('run')?.seconds ?? 1;
  type Moment = { x: number; z: number; yaw: number; name: string; at: number };
  const walks = { x: 0, z: 0, yaw: 0, name: 'walk' };
  const isOdd = (t: number): boolean => Math.floor(t) % 2 === 1;
  it.each<[string, (t: number) => Moment]>([
    [
      'a clip that leaps half a stride and nobody says so',
      (t) => ({ ...walks, z: 1.25 * t, at: (t + (isOdd(t) ? WALK / 2 : 0)) % WALK }),
    ],
    [
      'a walk that is a run in the next picture',
      (t) => ({
        ...walks,
        z: 1.25 * t,
        ...(isOdd(t) ? { name: 'run', at: t % RUN } : { at: t % WALK }),
      }),
    ],
    ['carried sideways along a wall they face', (t) => ({ ...walks, x: t, at: t % WALK })],
    ['carried slantwise', (t) => ({ ...walks, x: 0.9 * t, z: 0.9 * t, at: t % WALK })],
    [
      'turned by eighty degrees in one picture',
      (t) => ({ ...walks, yaw: Math.floor(t) * 1.4, at: t % WALK }),
    ],
  ])('HAS NO FOOT FLUNG OUT TO THE SIDE, NOR LEFT ACROSS THE OTHER: %s', (_, goes) => {
    const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
    const person = new PersonBody(skeleton, {
      person: PERSON_PARTS,
      rest,
      limits: bodyLimits(rig),
    });
    const told = createPlaced(createPose(JOINTS.length));
    const sideOf = (name: 'leftFoot' | 'rightFoot'): number =>
      ((skeleton.world[indexOf(name) * 16 + 12] as number) -
        (skeleton.world[indexOf('hips') * 16 + 12] as number)) *
      (name === 'leftFoot' ? 1 : -1);
    let [out, across, longest] = [0, 0, 0];
    for (let f = 0; f < 420; f += 1) {
      const { x, z, yaw, name, at } = goes(f / 60);
      playMotion(rig, name, at, told);
      person.pose.translation.set(told.pose.translation);
      person.pose.rotation.set(told.pose.rotation);
      person.pose.scale.set(told.pose.scale);
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      person.show([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, 0, z, 1], 1 / 60, { stands: true });
      if (f < 30) continue;
      const sides = [sideOf('leftFoot'), sideOf('rightFoot')];
      out = Math.max(...sides) > 0.3 ? out + 1 : 0;
      across = Math.min(...sides) < -0.12 ? across + 1 : 0;
      longest = Math.max(longest, out, across);
    }
    /* In pictures: a tenth of a second, in the sharpest of these. */
    expect(longest).toBeLessThan(7);
  });
});

/** Somebody who goes down or up a long stair of 17 centimetres to 34, twelve metres of it, put along the line of its edges as a character on a ramp is. In centimetres and degrees, from seven tenths of a second after it began: how far the hips go over and under that line, how far a thigh turns in one picture, and how high an ankle is over the step under it. */
function onStair(name: string, pace: number, speed: number, rise: number) {
  const tread = 0.34;
  const seconds = motionNamed(name)?.seconds ?? 1;
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const ground = (_: number, z: number): number =>
    rise * Math.max(0, Math.floor((z - 1) / tread) + 1);
  const told = createPlaced(createPose(JOINTS.length));
  const hips: number[] = [];
  const was = new Float32Array(4);
  let [thigh, ankle, slope, first] = [0, 0, 0, true];
  for (let f = 0; f < (12 / speed) * 60; f += 1) {
    const z = (f / 60) * speed;
    const line = Math.max(0, z - 1 + tread / 2) * (rise / tread);
    playMotion(rig, name, ((f / 60) * (speed / pace)) % seconds, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    person.show([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, line, z, 1], 1 / 60, {
      stands: true,
      ground,
    });
    const now = person.pose.rotation.subarray(
      indexOf('leftUpperLeg') * 4,
      indexOf('leftUpperLeg') * 4 + 4,
    );
    if (f / 60 > 1 / speed + 0.7) {
      hips.push((skeleton.world[indexOf('hips') * 16 + 13] as number) * 100);
      const same = Math.abs(now.reduce((sum, x, c) => sum + x * (was[c] as number), 0));
      if (!first) thigh = Math.max(thigh, (Math.acos(Math.min(1, same)) * 360) / Math.PI);
      first = false;
      for (const side of ['leftFoot', 'rightFoot'] as const) {
        const o = indexOf(side) * 16 + 12;
        const under = ground(0, (skeleton.world[o + 2] as number) + z);
        ankle = Math.max(ankle, ((skeleton.world[o + 1] as number) + line - under) * 100);
      }
      slope = person.slope;
    }
    was.set(now);
  }
  const mean = hips.reduce((a, b) => a + b, 0) / hips.length;
  return {
    under: mean - Math.min(...hips),
    over: Math.max(...hips) - mean,
    mean,
    thigh,
    ankle,
    slope,
  };
}

describe('a gait for stairs', () => {
  /* As they were with the flat gaits and before their feet went along the edges: the hips 9 and 11 centimetres in all, a thigh that turned by 154 and 169 degrees in one picture, a heel at 134. */
  it.each([
    ['walkDown', 1.41, 1.6, -0.17, 3, 20, 50],
    ['runDown', 4.4, 4.85, -0.17, 3, 32, 50],
    ['walkUp', 1.17, 1.4, 0.17, 9, 32, 50],
    ['runUp', 3.7, 4.85, 0.17, 9, 32, 50],
  ])(
    'KEEPS THE HIPS OF %s ON THE LINE OF THE STAIR AND ITS HEELS DOWN, with no leg that is elsewhere in the next picture',
    (name, pace, speed, rise, goes, turns, high) => {
      const seen = onStair(name, pace, speed, rise);
      expect(seen.under + seen.over).toBeLessThan(goes);
      expect(seen.thigh).toBeLessThan(turns);
      expect(seen.ankle).toBeLessThan(high);
      /* 17 to 34 is half, and that is what a game mixes them in by. */
      expect(Math.abs(seen.slope - rise / 0.34)).toBeLessThan(0.1);
    },
  );

  it('HAS NO THIGH SPIN ABOUT IN SOMEBODY WHO RUNS DOWN WITH THE FLAT RUN ALL THE SAME', () => {
    expect(onStair('run', 4.3, 4.85, -0.17).thigh).toBeLessThan(32);
  });

  it('IS IN STEP WITH THE FLAT GAIT: a foot is ahead at the same part of its round, so the two can be mixed', () => {
    const told = createPlaced(createPose(JOINTS.length));
    const ahead = (name: string): number => {
      const seconds = motionNamed(name)?.seconds ?? 1;
      let [most, at] = [-1, 0];
      for (let i = 0; i < 32; i += 1) {
        playMotion(rig, name, (i / 32) * seconds, told);
        const z = told.at[indexOf('leftFoot') * 3 + 2] as number;
        if (z > most) [most, at] = [z, i / 32];
      }
      return at > 0.5 ? at - 1 : at;
    };
    for (const [flat, stairs] of [
      ['walk', 'walkDown'],
      ['walk', 'walkUp'],
      ['run', 'runDown'],
      ['run', 'runUp'],
    ] as const)
      expect(Math.abs(ahead(flat) - ahead(stairs)), stairs).toBeLessThan(0.08);
  });
});

/**
 * Twelve metres down 26.6 degrees, in the four figures that say whether legs are right on a slope, all in centimetres but the last but one: how far the hips go to either side of the line of the slope; how much farther a foot goes in a picture than it did in the one before; for how many pictures together both feet are more than twenty behind the
 * hips; and how far a foot is from where its stride has it, laid along the slope.
 */
function figuresOf(name: string, pace: number, speed: number, tread: number) {
  const slope = -0.5;
  const seconds = motionNamed(name)?.seconds ?? 1;
  const [skeleton, own] = [0, 1].map(() => new Skeleton(SKELETON_JOINTS, rig.inverseBind)) as [
    Skeleton,
    Skeleton,
  ];
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const ground = (_: number, z: number): number =>
    z < 1 ? 0 : tread > 0 ? slope * tread * (Math.floor((z - 1) / tread) + 1) : slope * (z - 1);
  const told = createPlaced(createPose(JOINTS.length));
  const hips: number[] = [];
  const paths: number[][][] = [[], []];
  let [jolt, behind, longest, off] = [0, 0, 0, 0];
  for (let f = 0; (f / 60) * speed < 13; f += 1) {
    const z = (f / 60) * speed;
    const y = z < 1 - tread / 2 ? 0 : slope * (z - 1 + tread / 2);
    playMotion(rig, name, ((f / 60) * (speed / pace)) % seconds, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    own.applyPose(told.pose);
    person.show([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1], 1 / 60, { stands: true, ground });
    /* From seven tenths of a second after the slope began. */
    const isOn = f / 60 > 1 / speed + 0.7;
    const at = (of: Skeleton, joint: 'hips' | 'leftFoot' | 'rightFoot'): number[] =>
      [0, 1, 2].map((c) => of.world[indexOf(joint) * 16 + 12 + c] as number);
    const feet = (['leftFoot', 'rightFoot'] as const).map((foot, i) => {
      const [is, was] = [at(skeleton, foot), at(own, foot)];
      const path = paths[i] as number[][];
      path.push([is[0]!, is[1]! + y, is[2]! + z]);
      const [a, b, c] = path.slice(-3) as [number[], number[], number[]];
      if (isOn && c !== undefined)
        jolt = Math.max(jolt, Math.hypot(...c.map((x, k) => x - 2 * b[k]! + a[k]!)));
      if (isOn)
        off = Math.max(
          off,
          Math.hypot(is[0]! - was[0]!, is[1]! - was[1]! - slope * was[2]!, is[2]! - was[2]!),
        );
      return is[2]!;
    });
    behind = isOn && Math.max(...feet) < at(skeleton, 'hips')[2]! - 0.2 ? behind + 1 : 0;
    longest = Math.max(longest, behind);
    if (isOn) hips.push(at(skeleton, 'hips')[1]!);
  }
  const mean = hips.reduce((a, b) => a + b, 0) / hips.length;
  return {
    under: (mean - Math.min(...hips)) * 100,
    over: (Math.max(...hips) - mean) * 100,
    jolt: jolt * 100,
    behind: longest,
    off: off * 100,
  };
}

describe('down a slope of 26.6 degrees', () => {
  it.each([
    /* A run that was put right by hand has 4.6 under and 5.2 over, 7, 1 picture and 25; a walk 3 for its feet. The gait by itself, on a floor, changes its feet's way by 8.4 and 3.7. Ours, a ramp and then a stair: 0.3 and 0.7 for the hips, 9.4 and 12.1, none and none, 7.4 and 19.7; walked 0.3 and 0.4, 7.7 and 5.7, none and none, 7.9 and 15.7. */
    ['runDown', 4.4, 4.85, 'a ramp', 0, { hips: 1, jolt: 11, off: 25 }],
    ['runDown', 4.4, 4.85, 'a stair', 0.34, { hips: 1, jolt: 13, off: 34 }],
    ['walkDown', 1.41, 1.6, 'a ramp', 0, { hips: 1, jolt: 8, off: 12 }],
    ['walkDown', 1.41, 1.6, 'a stair', 0.34, { hips: 1, jolt: 6.5, off: 20 }],
  ])(
    '%s AT %f OF ITS OWN PACE, %f A SECOND, ON %s: hips on its line, feet that go evenly, one of them always near',
    (name, pace, speed, _, tread, most) => {
      const is = figuresOf(name, pace, speed, tread);
      expect(is.under).toBeLessThan(most.hips);
      expect(is.over).toBeLessThan(most.hips);
      expect(is.jolt).toBeLessThan(most.jolt);
      expect(is.behind).toBeLessThanOrEqual(1);
      expect(is.off).toBeLessThan(most.off);
    },
  );
});

describe('somebody who goes over a flight of stairs', () => {
  /* Five steps of 17 centimetres to 30 up, a landing, and five down, as anybody is moved up a stair: evenly along its edges. */
  const [HIGH, DEEP, LANDING] = [0.17, 0.3, 1.1];
  const TOP = 5 * HIGH;
  const LONG = 10 * DEEP + LANDING;
  const from = (z: number): number => (z < LONG / 2 ? z : LONG - z);
  const ground = (_: number, z: number): number =>
    from(z) < 0 ? 0 : Math.min(TOP, Math.ceil(from(z) / DEEP + 1e-6) * HIGH);
  const evenly = (z: number): number => Math.max(0, Math.min(TOP, (from(z) / DEEP + 0.5) * HIGH));

  it.each([
    ['at sixty pictures a second', (): (() => number) => () => 1 / 60, 20],
    /* Two pictures of 45 thousandths have a toe four centimetres in the stone. */
    ['at pictures as uneven as on a screen', (): (() => number) => unevenPictures(45), 42],
  ])(
    'HAS NO TOE IN A RISER, NO FOOT THAT GOES ALONG A TREAD AND NO JOINT THAT IS ELSEWHERE IN THE NEXT PICTURE, %s',
    (_, pictures, sinks) => {
      const speed = 0.8;
      for (const begins of [0, 0.25, 0.5, 0.75]) {
        const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
        const person = new PersonBody(skeleton, {
          person: PERSON_PARTS,
          rest,
          limits: bodyLimits(rig),
          skin: { meshes: [mesh], inverseBind: rig.inverseBind },
        });
        /* It was: a toe 130 millimetres in the stone, a foot along a tread at 3.8 metres a second, and all of them up by 94 in one picture for a shin that touched an edge. A toe that leans on the riser as it is picked up is three centimetres in it. */
        const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, {
          ground,
          /* A shin leapt by 57 millimetres as its foot was taken up from behind, off a leg that was out straight. */
          lets: { leaps: 40, sinks, shakes: 6 },
        });
        const told = createPlaced(createPose(JOINTS.length));
        const next = pictures();
        let [now, round, goes, seen] = [0, begins, 1.5, 0];
        while (now * speed < LONG + 1.4) {
          const dt = next();
          now += dt;
          const z = now * speed - 0.8;
          round += (speed * dt) / goes;
          goes = playGait(rig, 'walk', round, person.slope, told);
          person.pose.translation.set(told.pose.translation);
          person.pose.rotation.set(told.pose.rotation);
          person.pose.scale.set(told.pose.scale);
          const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, evenly(z), z, 1];
          person.show(at, dt, { stands: true, ground });
          watch.see(person.pose, at, dt, { stands: true, told: told.pose });
          seen += 1;
        }
        expect(seen).toBeGreaterThan(200);
        expect(
          watch.found().map(({ says }) => says),
          `begun at ${begins}`,
        ).toEqual([]);
      }
    },
  );
});
