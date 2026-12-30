/** The engine's own movements one after another on one body, in two orders: what somebody did before is still in them. A run out of a kneel threw a foot by 281 millimetres, and each of the two by itself was right. */
import { PersonBody, Skeleton, checkShownMoves, createPose } from '@driftengine/animation';
import type { ShownBody } from '@driftengine/animation';
import { expect, test } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS } from './rig.ts';

const { rig } = figureOf(personLook({}));
const rest = restOfRig(rig);
/** How fast each goes over the ground by itself, in metres a second. */
const PACES: Readonly<Record<string, number>> = { walk: 1.42, run: 4.3 };

const somebody = (): ShownBody => {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const told = createPlaced(createPose(JOINTS.length));
  let [now, z, v] = ['', 0, 0];
  return {
    plays(name) {
      if (now !== '') person.begins({ seconds: 0.3 });
      now = name;
    },
    show(_, dt, t) {
      const motion = motionNamed(now);
      const pace = PACES[now] ?? 0;
      v += (pace - v) * Math.min(1, dt * 12);
      z += v * dt;
      const goes = pace > 0 ? t * Math.max(0.3, v / pace) : t;
      playMotion(rig, now, goes % (motion?.seconds ?? 1), told);
      person.pose.translation.set(told.pose.translation);
      person.pose.rotation.set(told.pose.rotation);
      person.pose.scale.set(told.pose.scale);
      const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1];
      const ownPlaces = motion?.ownPlaces === true ? Math.min(1, t / 0.3) : 0;
      person.show(at, dt, { stands: true, ownPlaces });
      return { pose: person.shown, at };
    },
  };
};

test('STANDING, WALKING, KNEELING, RUNNING AND CROUCHING COME OUT OF EACH OTHER, in either order, with nothing thrown', () => {
  const moves = [
    { name: 'stand', seconds: 1 },
    { name: 'walk', seconds: 1.3 },
    { name: 'kneel', seconds: 1.2 },
    { name: 'run', seconds: 1.2 },
    { name: 'crouch', seconds: 1.1 },
  ];
  expect(checkShownMoves(moves, SKELETON_JOINTS, somebody).map(({ says }) => says)).toEqual([]);
});
