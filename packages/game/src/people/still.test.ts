/** One of the people made here who comes to a stand and holds still, on a floor, a slope and a stair: nothing of them twitches. What anybody is let by who moves hid all of it. */
import {
  BodyTouch,
  PersonBody,
  Skeleton,
  bakeSolid,
  checkShown,
  createPose,
  personHands,
} from '@driftengine/animation';
import type { GroundAt, ShownPlay } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig, mesh } = figureOf(personLook({}));
const rest = restOfRig(rig);
const WALK = motionNamed('walk')?.seconds ?? 1;
const solid = bakeSolid([mesh], {
  parents: SKELETON_JOINTS.map(({ parent }) => parent),
  names: SKELETON_JOINTS.map(({ name }) => name),
  cell: 0.015,
});
/** How steep each is, and the ground of it. */
const GROUNDS: Readonly<Record<string, readonly [number, GroundAt | undefined]>> = {
  'a floor': [0, undefined],
  'a slope': [0.3, (_, z) => z * 0.3],
  'a stair': [0.5, (_, z) => Math.max(0, Math.ceil(z / 0.34 - 1e-6)) * 0.17],
};
/** Where they come to stand: a second of walking, and slower over a third of one. */
const STANDS = 1.13 * 1.25 + 0.056;
type Does = 'stands' | 'waits' | 'a hand on a rail' | 'down for something low' | 'a hand on a hip';

/** They walk there, stop, and are in `motion` from then on, with that to do. */
const comes =
  (motion: string, [steep, ground]: readonly [number, GroundAt | undefined], does: Does) =>
  (): ShownPlay => {
    const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
    const limits = bodyLimits(rig);
    const touch = new BodyTouch(skeleton, solid, personHands(SKELETON_JOINTS, rest, PERSON_PARTS), {
      limits,
    });
    const person = new PersonBody(skeleton, {
      person: PERSON_PARTS,
      rest,
      limits,
      skin: { meshes: [mesh], inverseBind: rig.inverseBind },
      ...(does === 'a hand on a hip' ? { touch } : {}),
    });
    const told = createPlaced(createPose(JOINTS.length));
    let [z, was] = [0, 'walk'];
    return {
      show(_, dt, t) {
        const v = t < 1 ? 1.25 : Math.max(0, 1.25 * (1 - (t - 1) / 0.35));
        z += v * dt;
        const name = v > 0.05 ? 'walk' : motion;
        if (name !== was) person.begins();
        was = name;
        playMotion(rig, name, name === 'walk' ? (z / 1.25) % WALK : t - 1.35, told);
        person.pose.translation.set(told.pose.translation);
        person.pose.rotation.set(told.pose.rotation);
        person.pose.scale.set(told.pose.scale);
        /* On a stair they are half a step up on every one of them. */
        const y = steep * (ground === undefined ? 0 : steep === 0.5 ? z + 0.17 : z);
        const comesIn = Math.min(1, Math.max(0, (t - 1.35) * 2));
        const at = STANDS * steep;
        if (does === 'a hand on a rail') person.reach('left', [0.4, at + 1, STANDS + 0.25]);
        if (does === 'down for something low')
          person.reach('right', [-0.1, at + 0.2, STANDS + 0.35], { weight: comesIn });
        if (does === 'a hand on a hip' && t > 1.4)
          touch.rest('left', {
            on: [indexOf('hips'), indexOf('leftUpperLeg')],
            fingers: [0.45, -0.75, 0.5],
            weight: Math.min(1, (t - 1.4) * 4),
          });
        const model = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1];
        person.show(model, dt, {
          stands: true,
          idles: does === 'waits' ? 1 : 0,
          ...(ground === undefined ? {} : { ground }),
        });
        return { pose: person.shown, at: model };
      },
    };
  };

describe('somebody who holds still', () => {
  it.each(
    Object.keys(GROUNDS).flatMap((on) =>
      (
        [
          ['stand', 'stands'],
          ['stand', 'waits'],
          ['stand', 'a hand on a rail'],
          ['stand', 'down for something low'],
          ['stand', 'a hand on a hip'],
          ['crouch', 'stands'],
          ['crouch', 'a hand on a rail'],
          ['crouch', 'down for something low'],
        ] as const
      ).map(([motion, does]) => [on, motion, does] as const),
    ),
  )('ON %s, IN %s, %s: NOTHING OF THEM TWITCHES', (on, motion, does) => {
    const [ground] = [GROUNDS[on] as (typeof GROUNDS)[string]];
    const found = checkShown(`${motion}, ${does}`, SKELETON_JOINTS, comes(motion, ground, does), {
      seconds: 7,
      /* From another time of a breath in each, and at pictures as uneven as a screen's. */
      rates: [
        { hz: 57, isUneven: true },
        { hz: 110, isUneven: true },
      ],
      /* How they come there is asked elsewhere. */
      degrees: 999,
      millimetres: 9999,
      /* A second after they stand. Laid on themselves a hand finds its place as they breathe, and an elbow swings with it. */
      still: { from: 2.6, millimetres: does === 'a hand on a hip' ? 2 : 1.8 },
    });
    expect(found.filter(({ kind }) => kind === 'stirs').map(({ says }) => says)).toEqual([]);
  });
});
