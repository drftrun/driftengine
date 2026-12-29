/** One of the people made here who gets up on an edge, from standing, walking, running and hanging, watched as they are drawn: no leg spins, and nothing of them is somewhere else in the next picture as it begins or as it is over. */
import {
  FigureWatch,
  LIMBS,
  OnEdge,
  PersonBody,
  Skeleton,
  createPose,
} from '@driftengine/animation';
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
const limits = bodyLimits(rig);
const EDGE = { at: [0, 0, 0], out: [0, 0, -1] };
const [BEFORE, LASTS, AFTER] = [40, 1.6 * 60, 50];
const ARMS = LIMBS.leftArm | LIMBS.rightArm;
const smooth = (t: number): number => {
  const s = Math.min(1, Math.max(0, t));
  return s * s * (3 - 2 * s);
};

/** What is wrong with somebody who comes so fast to an edge so high over where they stand and gets up on it, or who hangs from it. */
function climbs(
  from: 'stand' | 'walk' | 'run' | 'hang',
  high: number,
  speed: number,
  leaps: number,
): readonly string[] {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits });
  const atEdge = new OnEdge(skeleton, PERSON_PARTS, rest, limits);
  const told = createPlaced(createPose(JOINTS.length));
  const isHung = from === 'hang';
  const [y0, z0] = isHung
    ? [-atEdge.hangs, -atEdge.clear]
    : [-high, -atEdge.clear - 0.05 - speed * 0.1];
  const ground = (_: number, z: number): number => (z > 0 ? 0 : -high);
  const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, {
    limits,
    ground,
    lets: { leaps, floats: Infinity, sinks: Infinity },
  });
  for (let f = 0; f < BEFORE + LASTS + AFTER; f += 1) {
    const t = (f - BEFORE) / LASTS;
    const name = t < 0 && !isHung ? from : 'stand';
    playMotion(rig, name, (f / 60) % (motionNamed(name)?.seconds ?? 1), told);
    let [y, z] = [y0, z0];
    if (t < 0) z += ((f - BEFORE) / 60) * speed;
    else {
      /* Whoever ran brakes within a tenth of a second, and then up first and over. */
      const near = z0 + speed * 0.1 * (1 - Math.exp(-(f - BEFORE) / 6));
      y = y0 * (1 - smooth(t * 1.5));
      z = near + (atEdge.stands - near) * smooth(t * 2 - 1);
    }
    const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, y, z, 1];
    if (t < 0 && isHung) atEdge.hang(told.pose, m, EDGE, 1 / 60, { weight: 1, hasWall: true });
    if (f === BEFORE) atEdge.begin(m, EDGE);
    if (t >= 0 && t <= 1) atEdge.climb(told.pose, m, EDGE, t);
    person.pose.translation.set(told.pose.translation);
    person.pose.rotation.set(told.pose.rotation);
    person.pose.scale.set(told.pose.scale);
    const stands = t > 1 || (t < 0 && !isHung);
    person.show(m, 1 / 60, {
      firm: (isHung || t >= 0) && t < 0.6 ? ARMS : 0,
      stands,
      ...(isHung ? {} : { ground }),
    });
    /* How they run is not asked here. */
    if (f > BEFORE - 3) watch.see(person.pose, m, 1 / 60, { stands });
  }
  return watch.found().map(({ says }) => says);
}

describe('somebody who gets up on an edge', () => {
  it.each([
    ['stand', 0.8, 0],
    ['stand', 1, 0],
    ['stand', 1.25, 0],
    ['stand', 1.5, 0],
    ['stand', 1.75, 0],
    ['stand', 2, 0],
    ['walk', 1, 1.25],
    ['hang', 0, 0],
  ] as const)(
    'GOES THERE FROM HOW THEY WERE DRAWN AND ENDS AS THEY STAND: %s, %f metres up',
    (from, high, speed) => {
      expect(climbs(from, high, speed, 60)).toEqual([]);
    },
  );

  it.each([0.8, 1, 1.5])(
    'and from a run, whose feet stop within a picture or two: %f metres up',
    (high) => {
      expect(climbs('run', high, 3.2, 85)).toEqual([]);
    },
  );
});
