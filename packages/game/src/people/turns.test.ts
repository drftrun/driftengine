/** One of the people made here who turns where they stand, sets off and stops, watched as they are drawn: no knee twitches as a foot is picked up, and no foot loses its speed in the air as one movement becomes another. */
import { FigureWatch, PersonBody, Skeleton, checkShown, createPose } from '@driftengine/animation';
import type { ShownPlay } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS } from './rig.ts';

const { rig } = figureOf(personLook({}));
const rest = restOfRig(rig);
const LEGS = /Leg|Foot|Toe/;

interface Moment {
  readonly z: number;
  readonly yaw: number;
  readonly name: 'stand' | 'walk' | 'run';
  /** How fast the motion is played. */
  readonly rate: number;
}
/** What is wrong with the legs of somebody who goes as they are told for two seconds, from so far into what they do: farther off their way than `leaps` in a picture, or along the ground. */
function legs(goes: (f: number) => Moment, leaps: number, into: number, isTold: boolean): string[] {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const told = createPlaced(createPose(JOINTS.length));
  const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, { lets: { leaps } });
  let was = '';
  let at = 0;
  for (let f = 0; f < 120; f += 1) {
    const { z, yaw, name, rate } = goes(f);
    const { seconds } = motionNamed(name) ?? { seconds: 1 };
    if (name !== was) {
      at = into * seconds;
      if (was !== '') person.begins({ seconds: 0.2 });
      was = name;
    }
    at += rate / 60;
    playMotion(rig, name, at % seconds, told);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const m = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, z, 1];
    person.show(m, 1 / 60, { stands: true });
    /* How they run before is not asked here. */
    if (f > 28)
      watch.see(person.pose, m, 1 / 60, { stands: true, ...(isTold ? { told: told.pose } : {}) });
  }
  return watch
    .found()
    .filter(({ kind, name }) => (kind === 'leaps' || kind === 'slides') && LEGS.test(name))
    .map(({ says }) => says);
}

describe('somebody who turns where they stand', () => {
  it.each([
    [1, 180],
    [0.6, 180],
    [0.4, 180],
    [0.3, 180],
    [0.3, 90],
    [0.15, 90],
  ])('HAS NO KNEE THAT TWITCHES: in %f seconds by %f degrees, either way', (long, degrees) => {
    const pictures = Math.round(long * 60);
    for (const way of [1, -1])
      for (const into of [0, 0.3, 0.6]) {
        const by = (way * degrees * Math.PI) / 180;
        const turns = (f: number): Moment => ({
          z: 0,
          yaw: by * Math.min(1, Math.max(0, (f - 30) / pictures)),
          name: 'stand',
          rate: 1,
        });
        /* It was seventy, at any pace. */
        expect(legs(turns, 30, into, true), `${way} from ${into}`).toEqual([]);
      }
  });
});

describe('somebody whose movement becomes another', () => {
  const top = { walk: 1.42, run: 4.9 } as const;
  it.each([
    ['walk', true, 60],
    ['walk', false, 72],
    ['run', true, 100],
    ['run', false, 100],
  ] as const)(
    'KEEPS THE SPEED OF A FOOT IN THE AIR: a %s, and whether it is what begins: %s',
    (name, begins, leaps) => {
      for (let k = 0; k < 8; k += 1) {
        let z = 0;
        const lasts = name === 'run' ? 16 : 8;
        const goes = (f: number): Moment => {
          const u = Math.min(1, Math.max(0, (f - 41) / lasts));
          z += (top[name] * (begins ? u : 1 - u)) / 60;
          return {
            z,
            yaw: 0,
            name: f >= 42 === begins ? name : 'stand',
            rate: name === 'run' ? top.run / 4.3 : 1,
          };
        };
        const found = legs(goes, leaps, k / 8, false).filter((says) => says.includes('leaps'));
        expect(found, `from ${k}`).toEqual([]);
      }
    },
  );
});

describe('somebody in a very quick change', () => {
  /** From six tenths of a second on, over so many. */
  const over = (t: number, lasts: number): number =>
    lasts > 0 ? Math.min(1, Math.max(0, (t - 0.6) / lasts)) : t >= 0.6 ? 1 : 0;
  /** So fast, which way they face, what they do and how fast that is played, at any second. */
  type Quick = (t: number) => readonly [v: number, yaw: number, name: string, rate: number];
  const turns =
    (lasts: number, degrees: number): Quick =>
    (t) => [0, (over(t, lasts) * degrees * Math.PI) / 180, 'stand', 1];
  const sets =
    (name: string, pace: number, rate: number, lasts: number, begins: boolean): Quick =>
    (t) => {
      const u = over(t, lasts);
      return [pace * (begins ? u : 1 - u), 0, t >= 0.6 === begins ? name : 'stand', rate];
    };
  const played = (goes: Quick, into: number) => (): ShownPlay => {
    const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
    const person = new PersonBody(skeleton, {
      person: PERSON_PARTS,
      rest,
      limits: bodyLimits(rig),
    });
    const told = createPlaced(createPose(JOINTS.length));
    let [was, at, z] = ['', 0, 0];
    return {
      show(_, dt, t) {
        const [v, yaw, name, rate] = goes(t);
        const { seconds } = motionNamed(name) ?? { seconds: 1 };
        z += v * dt;
        if (name !== was) {
          at = into * seconds;
          if (was !== '') person.begins({ seconds: 0.2 });
          was = name;
        }
        at += rate * dt;
        playMotion(rig, name, at % seconds, told);
        person.pose.translation.set(told.pose.translation);
        person.pose.rotation.set(told.pose.rotation);
        person.pose.scale.set(told.pose.scale);
        const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
        const model = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, z, 1];
        person.show(model, dt, { stands: true });
        return { pose: person.shown, at: model };
      },
    };
  };
  /* A walk by itself has twenty-seven, and a run eighty-one. The joint of a hip that is turned with its body has 29, 38 and 57 of its own in the three turns, which no leg can do anything about. It was 52, 72, 151, 119, 101, 91 and 48. */
  it.each([
    ['is round in 0.2 seconds', turns(0.2, 180), 60, 20],
    ['is round in 0.15', turns(0.15, 180), 68, 20],
    ['is round in a tenth', turns(0.1, 180), 90, 36],
    ['sets off to a run in a quarter of one', sets('run', 4.9, 4.9 / 4.3, 0.27, true), 96, 22],
    ['is at a run at once', sets('run', 4.9, 4.9 / 4.3, 0, true), 106, 24],
    ['sets off to a walk', sets('walk', 1.42, 1, 0.13, true), 56, 19],
    ['stops dead from a walk', sets('walk', 1.42, 1, 0, false), 60, 15],
  ] as const)('HAS NO LEG THROWN who %s', (what, goes, millimetres, degrees) => {
    for (let k = 0; k < 6; k += 1) {
      const found = checkShown(what, SKELETON_JOINTS, played(goes, k / 6), {
        seconds: 1.6,
        rates: [
          { hz: 57, isUneven: false },
          { hz: 110, isUneven: false },
        ],
        millimetres,
        degrees,
      });
      expect(
        found
          .filter(({ name, kind }) => LEGS.test(name) && kind !== 'stands still')
          .map(({ says }) => says),
        `from ${k} of 6`,
      ).toEqual([]);
    }
  });
});
