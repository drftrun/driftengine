import { createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';
import { noTurns } from './handMade.ts';
import { bodyLimits } from './limits.ts';
import { applyTurns, createPlaced } from './posture.ts';
import { LIMBS, lookAt, mirroredTurns, reach } from './reach.ts';
import { JOINTS, makeRig } from './rig.ts';

const rig = makeRig({ height: 1.8, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 });
const at = (placed: ReturnType<typeof createPlaced>, name: string): [number, number, number] => {
  const j = (JOINTS as readonly string[]).indexOf(name);
  return [
    placed.at[j * 3] as number,
    placed.at[j * 3 + 1] as number,
    placed.at[j * 3 + 2] as number,
  ];
};
const posed = (own: ReturnType<typeof noTurns>) => {
  const placed = createPlaced(createPose(JOINTS.length));
  applyTurns(rig, own, [0, 0, 0], placed);
  return placed;
};

describe('a limb dragged and a head turned', () => {
  it('PUTS THE HAND WHERE IT IS DRAGGED, as far as the arm reaches, the elbow bent the way it was', () => {
    const own = noTurns(JOINTS.length);
    const before = posed(own);
    const shoulder = at(before, 'leftUpperArm');
    /* In front of the shoulder and a little below it, near enough for an arm to reach. */
    const target: [number, number, number] = [
      shoulder[0] + 0.1,
      shoulder[1] - 0.2,
      shoulder[2] + 0.35,
    ];
    const [upper, lower] = LIMBS['leftHand'] ?? ['', ''];
    expect(reach(before, own, upper, lower, 'leftHand', target)).toBe(true);
    const after = posed(own);
    const hand = at(after, 'leftHand');
    for (let k = 0; k < 3; k += 1) expect(hand[k]).toBeCloseTo(target[k] as number, 4);
    /* Nothing above the arm moved. */
    expect(at(after, 'leftShoulder')).toEqual(at(before, 'leftShoulder'));
  });

  it('REACHES TOWARD A TARGET IT CANNOT GET TO, and says so', () => {
    const own = noTurns(JOINTS.length);
    const before = posed(own);
    const shoulder = at(before, 'rightUpperArm');
    const far: [number, number, number] = [shoulder[0] - 3, shoulder[1], shoulder[2]];
    expect(reach(before, own, 'rightUpperArm', 'rightLowerArm', 'rightHand', far)).toBe(false);
    const hand = at(posed(own), 'rightHand');
    /* Straight out toward it: the hand is on the line from the shoulder, as far as the arm is long. */
    expect(hand[1]).toBeCloseTo(shoulder[1], 3);
    expect(hand[2]).toBeCloseTo(shoulder[2], 3);
  });

  it('TURNS THE HEAD TO FACE WHAT IT LOOKS AT', () => {
    const own = noTurns(JOINTS.length);
    const before = posed(own);
    const head = at(before, 'head');
    lookAt(before, own, 'head', [head[0] + 1, head[1], head[2] + 1]);
    /* Its front, +z as it was built, turned 45 degrees toward +x about y. */
    const j = (JOINTS as readonly string[]).indexOf('head');
    const [x, y, z, w] = [...posed(own).turn.subarray(j * 4, j * 4 + 4)] as [
      number,
      number,
      number,
      number,
    ];
    const front = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
    expect(front[0]).toBeCloseTo(Math.SQRT1_2, 4);
    expect(front[1]).toBeCloseTo(0, 4);
    expect(front[2]).toBeCloseTo(Math.SQRT1_2, 4);
  });

  it('mirrors a pose left for right', () => {
    expect(mirroredTurns({ leftUpperArm: [10, 20, 30], head: [0, 15, 0] })).toEqual({
      rightUpperArm: [10, -20, -30],
      head: [0, -15, 0],
    });
  });
});

describe('a limb dragged by somebody who keeps to how far joints go', () => {
  const limits = bodyLimits(rig, 'hard');
  const past = (own: ReturnType<typeof noTurns>): string[] =>
    JOINTS.filter((_, j) => limits.pastOf(j, own[j] as number[]) > 0.05);

  it('PUTS THE HAND WHERE IT IS DRAGGED WITH AN ARM THAT IS ONE, wherever that is about them', () => {
    for (const target of [
      [0.1, 1.5, 0.35],
      [-0.15, 1.2, 0.3],
      [0.45, 1.75, 0.1],
      [0.2, 0.95, -0.12],
    ] as [number, number, number][]) {
      const own = noTurns(JOINTS.length);
      const [upper, lower] = LIMBS['leftHand'] ?? ['', ''];
      expect(reach(posed(own), own, upper, lower, 'leftHand', target, limits), `${target}`).toBe(
        true,
      );
      const hand = at(posed(own), 'leftHand');
      for (let k = 0; k < 3; k += 1) expect(hand[k]).toBeCloseTo(target[k] as number, 2);
      expect(past(own), `${target}`).toEqual([]);
    }
  });

  it('bends a knee ahead where the leg was straight, and turns a head no farther than one goes', () => {
    const own = noTurns(JOINTS.length);
    const [upper, lower] = LIMBS['leftFoot'] ?? ['', ''];
    const foot = at(posed(own), 'leftFoot');
    reach(posed(own), own, upper, lower, 'leftFoot', [foot[0], foot[1] + 0.3, foot[2]], limits);
    expect(at(posed(own), 'leftLowerLeg')[2]).toBeGreaterThan(0.1);
    lookAt(posed(own), own, 'head', [0.2, 1.7, -4], limits);
    expect(past(own)).toEqual([]);
    const [, y, , w] = own[(JOINTS as readonly string[]).indexOf('head')] as number[];
    expect(Math.abs(2 * Math.atan2(y as number, w as number))).toBeGreaterThan(0.5);
  });
});
