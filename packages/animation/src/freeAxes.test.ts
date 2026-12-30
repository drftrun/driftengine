import type { JointLimit } from '@driftengine/drft';
import { expect, test } from 'vitest';

import { JOINTS, PARTS, of, standing } from './alive/fixture.ts';
import { freeAxes } from './freeAxes.ts';
import { personLimits } from './personLimits.ts';

const limits = personLimits(JOINTS, standing(), PARTS);
const named = (all: ReturnType<typeof freeAxes>): string[] =>
  all.map(({ name, axis }) => `${name} ${axis}`);

test('NAMES EVERY WAY OF A JOINT THAT NOBODY LIMITED, and of a whole person none but what they stand on and the ends of their fingers', () => {
  expect(
    named(freeAxes(JOINTS, limits, { leaves: ['hips', 'leftFingers', 'rightFingers'] })),
  ).toEqual([]);
  expect(named(freeAxes(JOINTS, limits)).filter((one) => one.startsWith('hips'))).toEqual([
    'hips folds',
    'hips leans',
    'hips turns',
  ]);
  /* An ankle nobody kept from nodding, and an elbow that nobody limited at all. */
  const forgot = limits
    .filter(({ joint }) => joint !== of('leftForearm'))
    .map((one): JointLimit =>
      one.joint === of('rightFoot') && one.kind === 'ball'
        ? { ...one, swing: [180, 180, one.swing[2], one.swing[3]] }
        : one,
    );
  const found = freeAxes(JOINTS, forgot, { leaves: ['hips', 'leftFingers', 'rightFingers'] });
  expect(named(found)).toEqual([
    'leftForearm folds',
    'leftForearm leans',
    'leftForearm turns',
    'rightFoot folds',
  ]);
  expect(found[3]!.says).toBe(
    '"rightFoot" bends any way it likes, to and fro: its limit is all the way round there',
  );
});

test('a hinge is free about its line where that is all the way round, and a ball about its length', () => {
  const wheel: JointLimit = {
    joint: of('head'),
    kind: 'hinge',
    axis: [1, 0, 0],
    from: -180,
    to: 180,
  };
  const owl: JointLimit = {
    joint: of('neck'),
    kind: 'ball',
    axis: [0, 1, 0],
    toward: [0, 0, 1],
    swing: [40, 40, 40, 40],
    twist: [-180, 180],
  };
  const leaves = JOINTS.map(({ name }) => name).filter(
    (name) => name !== 'head' && name !== 'neck',
  );
  expect(named(freeAxes(JOINTS, [wheel, owl], { leaves }))).toEqual(['neck turns', 'head folds']);
});
