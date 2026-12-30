import type { Joint } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { personOf } from './nameJoints.ts';

const chain = (...names: readonly (readonly [string, string | null])[]): Joint[] =>
  names.map(([name, up]) => ({
    name,
    parent: up === null ? -1 : names.findIndex(([one]) => one === up),
  }));

test('THE THIGH IS WHAT THE SHIN HANGS FROM, where a skeleton has a joint for the hip as well', () => {
  const legs = (['L', 'R'] as const).flatMap((s): [string, string | null][] => {
    const side = s === 'L' ? 'Left' : 'Right';
    return [
      [`${s}HipJoint`, 'Hips'],
      [`${side}UpLeg`, `${s}HipJoint`],
      [`${side}Leg`, `${side}UpLeg`],
      [`${side}Foot`, `${side}Leg`],
      [`${side}ToeBase`, `${side}Foot`],
    ];
  });
  const arms = ['Left', 'Right'].flatMap((side): [string, string | null][] => [
    [`${side}Shoulder`, 'Spine1'],
    [`${side}Arm`, `${side}Shoulder`],
    [`${side}ForeArm`, `${side}Arm`],
    [`${side}Hand`, `${side}ForeArm`],
  ]);
  const joints = chain(
    ['Hips', null],
    ...legs,
    ['LowerBack', 'Hips'],
    ['Spine', 'LowerBack'],
    ['Spine1', 'Spine'],
    ['Neck', 'Spine1'],
    ['Neck1', 'Neck'],
    ['Head', 'Neck1'],
    ...arms,
  );
  const person = personOf(joints);
  const name = (ref: string | number): string => joints[ref as number]!.name;
  expect(
    [person.left.thigh, person.right.thigh, person.left.shin, person.left.toe].map(name),
  ).toEqual(['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'LeftToeBase']);
  expect([person.neck, person.head, person.left.upperArm, person.right.hand].map(name)).toEqual([
    'Neck',
    'Head',
    'LeftArm',
    'RightHand',
  ]);
});

test('a skeleton that is nobody’s says what it is short of', () => {
  expect(() => personOf(chain(['crane', null], ['boom', 'crane'], ['hook', 'boom']))).toThrow(
    /not understood as a person's: it has no hips, head/,
  );
});
