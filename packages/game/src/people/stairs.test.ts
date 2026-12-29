/** One of the people made here on stairs, up and down and at several paces, watched as they are drawn. Nothing of it is seen on flat ground, and in a still picture of it neither. */
import { FigureWatch, PersonBody, Skeleton, SteadyFeet, createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig } = figureOf(personLook({}));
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
      const o = indexOf(`${side}Toe`) * 16 + 12;
      const [ty, tz] = [skeleton.world[o + 1] as number, skeleton.world[o + 2] as number];
      if (z < 1.5 || ty + y - ground(0, tz + z) < 0.12) continue;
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
      expect(ankles.length).toBeGreaterThan(40);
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
