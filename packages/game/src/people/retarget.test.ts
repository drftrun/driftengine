/** A skeleton somebody brought: that it is understood, and that what our people do is what it does. */
import { Skeleton, createPose } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import type { Joint } from '@driftengine/drft';
import { mat4, quat } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { gripAt } from '../view/held.ts';
import { gripOfJoint, gripsOfHuman, gripsOfRig } from './grips.ts';
import type { Grip } from './grips.ts';
import { nameJoints, readName } from './human.ts';
import { MOTIONS, sampleMotion } from './motions.ts';
import type { MotionName } from './motions.ts';
import { CHANNELS, applyRow, createPlaced, layOver, rowOf } from './posture.ts';
import type { Posture } from './posture.ts';
import { poseHuman, readHuman, understand } from './retarget.ts';
import type { Human } from './retarget.ts';
import { JOINTS, SKELETON_JOINTS, indexOf, makeRig } from './rig.ts';
import type { JointName } from './rig.ts';

type V = readonly [number, number, number];
/** Somebody with their arms straight out, in centimetres, as the usual motion library hands them over. */
const STRAIGHT: readonly (readonly [string, string | null, V])[] = [
  ['Hips', null, [0, 100, 0]],
  ['Spine', 'Hips', [0, 110, -1]],
  ['Spine1', 'Spine', [0, 122, -1]],
  ['Spine2', 'Spine1', [0, 135, -1]],
  ['Neck', 'Spine2', [0, 150, 0]],
  ['Head', 'Neck', [0, 160, 1]],
  ['HeadTop_End', 'Head', [0, 180, 1]],
  ...(['Left', 'Right'] as const).flatMap((side) => {
    const s = side === 'Left' ? 1 : -1;
    return [
      [`${side}Shoulder`, 'Spine2', [s * 5, 146, 0]],
      [`${side}Arm`, `${side}Shoulder`, [s * 18, 146, 0]],
      [`${side}ForeArm`, `${side}Arm`, [s * 46, 146, 0]],
      [`${side}Hand`, `${side}ForeArm`, [s * 72, 146, 0]],
      [`${side}HandMiddle1`, `${side}Hand`, [s * 81, 146, 0]],
      [`${side}HandMiddle2`, `${side}HandMiddle1`, [s * 85, 146, 0]],
      [`${side}HandThumb1`, `${side}Hand`, [s * 75, 145, 3]],
      [`${side}UpLeg`, 'Hips', [s * 9, 94, 0]],
      [`${side}Leg`, `${side}UpLeg`, [s * 10, 52, 1]],
      [`${side}Foot`, `${side}Leg`, [s * 10, 10, -1]],
      [`${side}ToeBase`, `${side}Foot`, [s * 12, 2, 12]],
    ] as const;
  }),
];

/** A skeleton of those joints, each with its axes turned some way of its own, as every tool turns them. */
function built(
  list: readonly (readonly [string, string | null, V])[],
  facing = 0,
): { readonly joints: Joint[]; readonly inverseBind: Float32Array } {
  const names = list.map(([name]) => name);
  const joints = list.map(([name, parent]) => ({
    name: `mixamorig:${name}`,
    parent: parent === null ? -1 : names.indexOf(parent),
  }));
  const inverseBind = new Float32Array(list.length * 16);
  const whole = mat4.fromYRotation(mat4.create(), facing);
  for (const [i, [, , at]] of list.entries()) {
    const q = quat.fromEuler(quat.create(), (i * 73) % 360, (i * 131) % 360, (i * 47) % 360);
    const world = mat4.multiply(
      mat4.create(),
      whole,
      mat4.fromRotationTranslation(mat4.create(), q, at as [number, number, number]),
    );
    inverseBind.set(mat4.invert(mat4.create(), world) as Float32Array, i * 16);
  }
  return { joints, inverseBind };
}

const human = (facing = 0): Human & { readonly inverseBind: Float32Array } => {
  const { joints, inverseBind } = built(STRAIGHT, facing);
  const found = understand(joints, inverseBind, 0);
  if ('missing' in found) throw new Error(found.missing.join());
  return { ...found, inverseBind };
};
const placesOf = (
  one: Human & { readonly inverseBind: Float32Array },
  pose: Pose,
): ((name: JointName) => V) => {
  const skeleton = new Skeleton(one.joints, one.inverseBind);
  skeleton.applyPose(pose);
  return (name) => {
    const joint = one.named.theirs[indexOf(name)] as number;
    return [12, 13, 14].map((k) => skeleton.world[joint * 16 + k] as number) as unknown as V;
  };
};

describe('a joint’s name', () => {
  it.each([
    ['mixamorig:LeftUpLeg', 'left', 'upleg'],
    ['upperarm_l', 'left', 'upperarm'],
    ['thigh.R', 'right', 'thigh'],
    ['J_Bip_L_UpperArm', 'left', 'upperarm'],
    ['Bip01 R Forearm', 'right', 'forearm'],
    ['DEF-shin.L', 'left', 'shin'],
    ['lShldr', 'left', 'shldr'],
    ['CC_Base_R_Clavicle', 'right', 'clavicle'],
    ['RightHand', 'right', 'hand'],
    ['spine_02', '', 'spine'],
    ['Armature|leftfoot', 'left', 'foot'],
  ])('%s is read', (name, side, word) => {
    expect(readName(name)).toEqual({ side, word });
  });

  it('A SPINE IS WHATEVER STANDS BETWEEN THE HIPS AND THE NECK, and a bone that helps one bend is nobody’s elbow', () => {
    const names: readonly (readonly [string, number])[] = [
      ['root', -1],
      ['pelvis', 0],
      ['spine_01', 1],
      ['spine_02', 2],
      ['spine_03', 3],
      ['spine_04', 4],
      ['spine_05', 5],
      ['neck_01', 6],
      ['neck_02', 7],
      ['head', 8],
      ['clavicle_l', 6],
      ['upperarm_l', 10],
      ['upperarm_twist_01_l', 11],
      ['lowerarm_l', 11],
      ['hand_l', 13],
      ['clavicle_r', 6],
      ['upperarm_r', 15],
      ['lowerarm_r', 16],
      ['hand_r', 17],
      ['thigh_l', 1],
      ['calf_l', 19],
      ['foot_l', 20],
      ['ball_l', 21],
      ['thigh_r', 1],
      ['calf_r', 23],
      ['foot_r', 24],
      ['ball_r', 25],
      ['ik_foot_l', 0],
    ];
    const { theirs, missing } = nameJoints(names.map(([name, parent]) => ({ name, parent })));
    expect(missing).toEqual([]);
    const told = Object.fromEntries(
      JOINTS.map((name, j) => [name, names[theirs[j] as number]?.[0]]),
    );
    expect(told).toMatchObject({
      hips: 'pelvis',
      spine: 'spine_01',
      chest: 'spine_05',
      neck: 'neck_01',
      head: 'head',
      leftShoulder: 'clavicle_l',
      leftUpperArm: 'upperarm_l',
      leftLowerArm: 'lowerarm_l',
      leftToe: 'ball_l',
      rightFoot: 'foot_r',
    });
  });

  it('leaves out the name of the file that some tools put before every joint', () => {
    const names = STRAIGHT.map(([name, parent]) => ({
      name: `walker_003_${name}`,
      parent: parent === null ? -1 : STRAIGHT.findIndex(([one]) => one === parent),
    }));
    expect(nameJoints(names).missing).toEqual([]);
  });

  it('says what a skeleton that is nobody’s is short of', () => {
    const { missing } = nameJoints([
      { name: 'root', parent: -1 },
      { name: 'wheel_l', parent: 0 },
    ]);
    expect(missing).toContain('hips');
    expect(missing).toContain('leftHand');
  });
});

describe('our motions on their body', () => {
  it.each([0, Math.PI / 2, Math.PI])(
    'EVERY JOINT OF THEIRS IS WHERE THE POSTURE PUTS IT, whatever way they were built and facing (%f)',
    (facing) => {
      const one = human(facing);
      expect(Math.cos((one.faces * Math.PI) / 180 - facing)).toBeCloseTo(1, 6);
      const placed = createPlaced(createPose(JOINTS.length));
      const pose = createPose(one.joints.length);
      const row = new Float32Array(CHANNELS);
      const [s, c] = [Math.sin(facing), Math.cos(facing)];
      for (const name of [
        'stand',
        'run',
        'cross',
        'roundKick',
        'lie',
        'crouch',
        'shield',
      ] as MotionName[]) {
        const motion = MOTIONS[name];
        applyRow(one.rig, sampleMotion(motion, motion.hit || motion.seconds * 0.3, row), placed);
        const where = placesOf(one, poseHuman(one, placed, pose));
        for (const joint of [
          'hips',
          'head',
          'leftLowerArm',
          'leftHand',
          'rightHand',
          'rightLowerLeg',
          'leftFoot',
          'rightFoot',
        ] as const) {
          const [x, y, z] = [0, 1, 2].map(
            (k) => placed.at[indexOf(joint) * 3 + k] as number,
          ) as unknown as V;
          const there = where(joint);
          const said = `${name}: ${joint}`;
          /* A millimetre, in centimetres: what is left over is the bend their elbows were built with. */
          expect(Math.abs(there[0] - (x * c + z * s)), said).toBeLessThan(0.1);
          expect(Math.abs(there[1] - y), said).toBeLessThan(0.1);
          expect(Math.abs(there[2] - (z * c - x * s)), said).toBeLessThan(0.1);
        }
      }
    },
  );

  it('a fist closes their fingers and leaves the hand where it is', () => {
    const one = human();
    const placed = createPlaced(createPose(JOINTS.length));
    const pose = createPose(one.joints.length);
    const tip = (name: MotionName): number => {
      applyRow(one.rig, sampleMotion(MOTIONS[name], 0, new Float32Array(CHANNELS)), placed);
      const skeleton = new Skeleton(one.joints, one.inverseBind);
      skeleton.applyPose(poseHuman(one, placed, pose));
      const at = (joint: string): V => {
        const i = one.joints.findIndex((each) => each.name.endsWith(joint));
        return [12, 13, 14].map((k) => skeleton.world[i * 16 + k] as number) as unknown as V;
      };
      const [a, b, c] = [at('LeftForeArm'), at('LeftHand'), at('LeftHandMiddle2')];
      return (
        Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) -
        Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
      );
    };
    expect(tip('guard')).toBeLessThan(tip('point') - 2);
  });
});

describe('their motions on our body', () => {
  it('COMES BACK AS IT WENT: a posture carried to them and read again is the same one', () => {
    const one = human(0.7);
    const placed = createPlaced(createPose(JOINTS.length));
    const again = createPlaced(createPose(JOINTS.length));
    const pose = createPose(one.joints.length);
    for (const name of ['walk', 'hook', 'sit', 'knee'] as MotionName[]) {
      applyRow(one.rig, sampleMotion(MOTIONS[name], 0.2, new Float32Array(CHANNELS)), placed);
      readHuman(one, poseHuman(one, placed, pose), one.rig, again);
      for (const joint of [
        'hips',
        'chest',
        'head',
        'leftHand',
        'rightFoot',
        'leftLowerLeg',
      ] as const)
        for (let k = 1; k < 3; k += 1)
          expect(again.at[indexOf(joint) * 3 + k], `${name}: ${joint}`).toBeCloseTo(
            (placed.at[indexOf(joint) * 3 + k] as number) -
              (k === 2 ? (placed.at[2] as number) : 0),
            1,
          );
    }
  });
});

// ---------------------------------------------------------------- what is in a hand stays in it

const PROPORTIONS = { height: 1.75, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 };
const still = (scale: number): Float32Array =>
  Float32Array.of(scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 1);

interface Seen {
  readonly y: readonly number[];
  readonly z: readonly number[];
  readonly at: readonly number[];
  readonly wrist: readonly number[];
}
const seen = (skeleton: Skeleton, grip: Grip, scale: number, wrist: number): Seen => {
  const m = gripAt({ at: still(scale), palette: skeleton.palette, grip }, new Float32Array(16));
  return {
    y: [...m.subarray(4, 7)],
    z: [...m.subarray(8, 11)],
    at: [...m.subarray(12, 15)],
    wrist: [...skeleton.world.subarray(wrist * 16 + 12, wrist * 16 + 15)].map((one) => one * scale),
  };
};

/** One of ours in a posture, and somebody brought in centimetres with their arms straight out, facing anywhere. */
function both(posture: Posture, place: 'right-hand' | 'left-hand', facing = 0): [Seen, Seen] {
  const joint = place === 'right-hand' ? 'rightHand' : 'leftHand';
  const row = new Float32Array(CHANNELS);
  layOver(row, [posture]);
  const rig = makeRig(PROPORTIONS);
  const ours = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const placed = createPlaced(createPose(JOINTS.length));
  applyRow(rig, row, placed);
  ours.applyPose(placed.pose);
  const { joints, inverseBind } = built(STRAIGHT, facing);
  const human = understand(joints, inverseBind, 0);
  if ('missing' in human) throw new Error(human.missing.join());
  const theirs = new Skeleton(joints, inverseBind);
  const pose: Pose = createPose(joints.length);
  const onThem = createPlaced(createPose(JOINTS.length));
  applyRow(human.rig, row, onThem);
  theirs.applyPose(poseHuman(human, onThem, pose));
  return [
    seen(ours, gripsOfRig(rig)[place], 1, indexOf(joint)),
    seen(
      theirs,
      gripsOfHuman(human, inverseBind)[place],
      0.01,
      human.named.theirs[indexOf(joint)] as number,
    ),
  ];
}
const far = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot(...a.map((one, i) => one - (b[i] as number)));

describe.each(['right-hand', 'left-hand'] as const)('what is in the %s', (place) => {
  const side = place === 'right-hand' ? 'r' : 'l';

  it('STANDS UP FROM A BENT ARM AND POINTS ON FROM A STRAIGHT ONE, on ours and on theirs', () => {
    for (const one of both({ [`${side}Arm`]: 0, [`${side}Elbow`]: 90 }, place)) {
      expect(one.y[1]).toBeGreaterThan(0.95);
      expect(one.z[2]).toBeGreaterThan(0.95);
    }
    for (const one of both({ [`${side}Arm`]: 90 }, place)) {
      expect(one.y[1]).toBeGreaterThan(0.95);
      expect(one.z[2]).toBeGreaterThan(0.95);
    }
    /* Hanging down, a blade points ahead and a barrel at the ground. */
    for (const one of both({}, place)) {
      expect(one.y[2]).toBeGreaterThan(0.95);
      expect(one.z[1]).toBeLessThan(-0.95);
    }
  });

  it('is in the palm and as large as it says, whatever units the body was made in', () => {
    for (const one of both({ [`${side}Arm`]: 40, [`${side}Elbow`]: 50 }, place)) {
      expect(far(one.at, one.wrist)).toBeGreaterThan(0.06);
      expect(far(one.at, one.wrist)).toBeLessThan(0.11);
      expect(Math.hypot(...one.y)).toBeCloseTo(1, 5);
      expect(Math.hypot(...one.z)).toBeCloseTo(1, 5);
    }
  });

  it('turns with somebody whose file has them facing another way', () => {
    const [, them] = both({ [`${side}Arm`]: 90 }, place, Math.PI / 2);
    expect(them.y[1]).toBeGreaterThan(0.95);
    expect(them.z[0]).toBeGreaterThan(0.95);
  });
});

it('a joint of a body that is nobody’s is found by its name, however it is written', () => {
  const { joints, inverseBind } = built(STRAIGHT);
  const grip = gripOfJoint(joints, inverseBind, ' MIXAMORIG:head ');
  expect(grip?.joint).toBe(joints.findIndex((one) => one.name.endsWith(':Head')));
  expect([...(grip?.built.subarray(12, 15) ?? [])].map(Math.round)).toEqual([0, 160, 1]);
  expect(gripOfJoint(joints, inverseBind, 'tail')).toBeNull();
  expect(gripOfJoint(joints, inverseBind, '')).toBeNull();
});

it('an arm that holds something keeps it up through a walk, and the rest of the row is the walk’s', () => {
  const row = rowOf({ rArm: -30, rElbow: 10, lArm: 25, lLeg: 20 });
  layOver(row, [{ rArm: 26, rElbow: 74 }]);
  expect([...row]).toEqual([...rowOf({ rArm: 26, rElbow: 74, lArm: 25, lLeg: 20 })]);
});
