import type { Joint } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { FRAME, JOINTS, PARTS, at, seenAt, standing } from './alive/fixture.ts';
import { FigureWatch } from './alive/figureWatch.ts';
import { solveTwoBone } from './ik.ts';
import { JointLimits } from './limits.ts';
import { PersonBody } from './personBody.ts';
import { createPose, restPose } from './pose.ts';
import { Skeleton } from './skeleton.ts';

/** An arm of 27 and 22 centimetres that hangs straight down, whose elbow folds to forty degrees short of shut. */
const ARM: readonly Joint[] = [
  { name: 'upper', parent: -1 },
  { name: 'fore', parent: 0 },
  { name: 'hand', parent: 1 },
];
function arm() {
  const pose = createPose(3);
  restPose(3, pose);
  pose.translation.set([0, 0, 0, 0, -0.27, 0, 0, -0.22, 0]);
  const rest = createPose(3);
  restPose(3, rest);
  rest.translation.set(pose.translation);
  const limits = new JointLimits(
    ARM,
    rest,
    [{ joint: 1, kind: 'hinge', axis: [1, 0, 0], from: -140, to: 0 }],
    'hard',
  );
  return { pose, limits, skeleton: new Skeleton([...ARM], new Float32Array(48)) };
}
const sent = (far: number, isLimited: boolean) => {
  const { pose, limits, skeleton } = arm();
  const lacks = { tooFar: 0, tooNear: 0 };
  const isThere = solveTwoBone(skeleton, pose, 0, 1, 2, [0, 0, far], [0, -1, 0], {
    lacks,
    ...(isLimited ? { limits } : {}),
  });
  return { isThere, ...lacks };
};

describe('what a limb is out of reach by', () => {
  it('IS TOLD FOR A PLACE THAT IS TOO NEAR AS WELL, by how far its elbow folds', () => {
    /* The root of 27 squared and 22 squared less twice both by the cosine of forty: 17.4 centimetres. */
    const least = Math.sqrt(
      0.27 ** 2 + 0.22 ** 2 - 2 * 0.27 * 0.22 * Math.cos((40 * Math.PI) / 180),
    );
    expect(least).toBeCloseTo(0.1741, 4);
    expect(sent(0.1, true)).toMatchObject({ isThere: false, tooFar: 0 });
    expect(sent(0.1, true).tooNear).toBeCloseTo(0.0741, 4);
    /* By its bones alone it is there, folded flatter than any elbow. */
    expect(sent(0.1, false)).toEqual({ isThere: true, tooFar: 0, tooNear: 0 });
    expect(sent(0.03, false).tooNear).toBeCloseTo(0.02, 5);
  });

  it('and for one that is too far, and nought for all in between', () => {
    for (const isLimited of [true, false]) {
      expect(sent(0.6, isLimited)).toMatchObject({ isThere: false, tooNear: 0 });
      expect(sent(0.6, isLimited).tooFar).toBeCloseTo(0.11, 5);
      expect(sent(0.3, isLimited)).toEqual({ isThere: true, tooFar: 0, tooNear: 0 });
    }
  });

  it('A PERSON TELLS IT OF EACH HAND AND FOOT, AND THE WATCH FAILS ON IT', () => {
    const skeleton = new Skeleton([...JOINTS], new Float32Array(JOINTS.length * 16));
    const person = new PersonBody(skeleton, { person: PARTS, rest: standing() });
    const watch = new FigureWatch(JOINTS, PARTS, standing());
    const m = at(0, 0, 0);
    const [shoulder, foot] = ['leftUpperArm', 'leftFoot'].map((name) =>
      seenAt(standing(), m, name),
    );
    const says = (place: readonly number[]): readonly string[] => {
      for (let k = 0; k < 8; k += 1) {
        person.pose.rotation.set(standing().rotation);
        person.pose.translation.set(standing().translation);
        person.reach('left', place, { trunk: 0 });
        person.reach('leftFoot', foot!);
        person.show(m, FRAME, { stands: true });
        watch.see(person.shown, m, FRAME, {
          stands: true,
          reaches: (['left', 'leftFoot'] as const).map((name) => ({
            name,
            lacks: person.lacksOf(name),
          })),
        });
      }
      return watch
        .found()
        .filter(({ kind }) => kind === 'misses')
        .map((one) => one.says);
    };
    const [x, y, z] = shoulder as [number, number, number];
    expect(says([x, y - 0.2, z + 0.35])).toEqual([]);
    expect(person.lacksOf('left')).toEqual({ tooFar: 0, tooNear: 0 });
    expect(says([x, y, z + 0.05])[0]).toMatch(
      /"left, too near" misses: \d+(\.\d)? mm out of its reach/,
    );
    expect(says([x, y, z + 1.5]).join()).toMatch(
      /"left, too far" misses: \d+(\.\d)? mm out of its reach/,
    );
    expect(person.lacksOf('leftFoot').tooFar).toBeLessThan(0.002);
  });
});
