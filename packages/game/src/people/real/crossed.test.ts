/** The arms of real people as they cross them, and the gloves on them: whoever they are and whatever they wear. */
import { beforeAll, describe, expect, it } from 'vitest';
import { BodyTouch, Skeleton, createPose, personHands } from '@driftengine/animation';

import { PERSON_PARTS, bodyLimits, restOfRig } from '../limits.ts';
import { ORDINARY } from '../look.ts';
import type { Look } from '../look.ts';
import { SKELETON_JOINTS, indexOf } from '../rig.ts';
import type { JointName } from '../rig.ts';
import { solidOf } from '../solid.ts';
import { personBytes } from './bytes.ts';
import { cuffed } from './cuffs.ts';
import { realFigureOf } from './figure.ts';
import { readPerson } from './file.ts';
import type { PersonFile } from './file.ts';

let file: PersonFile;
beforeAll(async () => {
  file = readPerson(await personBytes());
});
const BODIES: Readonly<Record<string, Partial<Look>>> = {
  'in boxing gloves, and strong': {
    hands: 'mitts',
    muscle: 0.85,
    build: 0.62,
    shoulders: 1.16,
    height: 1.9,
    top: 'none',
  },
  'thin, with bare hands': { build: 0, muscle: 0 },
  'a woman in a coat': { figure: 1, top: 'coat' },
  'heavy, in a jacket': { build: 1, top: 'jacket' },
};
const crossing = (look: Partial<Look>, top: 'left' | 'right') => {
  const made = realFigureOf(file, { ...ORDINARY, body: 'real', hair: 'none', ...look }, 1);
  const { rig } = made;
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const rest = restOfRig(rig);
  const touch = new BodyTouch(
    skeleton,
    solidOf(made),
    personHands(skeleton.joints, rest, PERSON_PARTS),
    {
      limits: bodyLimits(rig),
    },
  );
  const pose = createPose(SKELETON_JOINTS.length);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  pose.scale.set(rest.scale);
  const below: 'left' | 'right' = top === 'left' ? 'right' : 'left';
  for (const [hand, other] of [
    [below, top],
    [top, below],
  ] as const)
    touch.rest(hand, { on: [`${other}LowerArm`, `${other}UpperArm`] });
  touch.settle(pose, 1 / 60);
  const place = (name: JointName): readonly [number, number, number] => {
    const o = indexOf(name) * 16 + 12;
    /* As somebody of an ordinary height has it, and with whoever is on top on the left. */
    const [x, y, z] = [...skeleton.world.slice(o, o + 3)].map((v) => (v * 1.75) / rig.unit);
    return [(top === 'left' ? 1 : -1) * (x ?? 0), y ?? 0, z ?? 0];
  };
  return { touch, place, below };
};

describe('real people who cross their arms', () => {
  it.each(Object.keys(BODIES))('HAVE THEM ON THEIR CHEST AND NOT IN THE AIR: %s', (who) => {
    for (const top of ['left', 'right'] as const) {
      const { touch, place, below } = crossing(BODIES[who] as Partial<Look>, top);
      const shoulder = place(`${top}UpperArm`)[1];
      for (const [side, out] of [
        [top, 1],
        [below, -1],
      ] as const) {
        const [elbow, wrist] = [place(`${side}LowerArm`), place(`${side}Hand`)];
        expect(elbow[0] * out, 'an elbow at its own side').toBeGreaterThan(0.12);
        expect(shoulder - elbow[1], 'and well under its shoulder').toBeGreaterThan(0.09);
        /* Past the middle of them, where a hand that only reaches its own side would be short of it. */
        expect(wrist[0] * out, 'a wrist about the middle').toBeLessThan(0.05);
        expect(wrist[0] * out).toBeGreaterThan(-0.12);
        expect(wrist[2], 'and no farther ahead than a chest and an arm on it').toBeLessThan(0.32);
        expect(touch.deepest(side).depth, 'a glove may be squeezed, and an arm not').toBeLessThan(
          0.07,
        );
      }
      const over = place(`${top}Hand`)[1] - place(`${below}Hand`)[1];
      expect(over, 'one over the other').toBeGreaterThan(0.02);
      expect(over, 'and on it').toBeLessThan(0.13);
    }
  });
});

describe('the cuff of a boxing glove', () => {
  /** A forearm along −y, as thick as said, its wrist at the middle of everything, and round it a cuff that is 4 cm from its middle. */
  const ring = (thick: number, heights: readonly number[]): Float32Array =>
    new Float32Array(
      heights.flatMap((y) =>
        Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).flatMap((a) => [
          Math.cos(a) * thick,
          y,
          Math.sin(a) * thick,
        ]),
      ),
    );
  const heights = [0.06, 0.04, 0.02, 0];
  const around = (thick: number) => {
    const points = ring(0.04, heights);
    const n = points.length / 3;
    const joints = new Uint8Array(n * 4).map((_, i) => (i % 4 === 0 ? 5 : 0));
    const weights = new Uint8Array(n * 4).map((_, i) => (i % 4 === 0 ? 255 : 0));
    const skin = ring(
      thick,
      Array.from({ length: 20 }, (_, i) => 0.08 - i * 0.005),
    );
    cuffed({
      points,
      isCuff: () => true,
      joints,
      weights,
      skin,
      arms: [{ elbow: [0, 0.3, 0], wrist: [0, 0, 0], forearm: 4, hand: 5 }],
    });
    const far = Array.from({ length: n }, (_, i) =>
      Math.hypot(points[i * 3] as number, points[i * 3 + 2] as number),
    );
    return { far, joints, weights };
  };

  it('IS WIDER THAN THE ARM IN IT, whoever has it on, and as it was made on a thin one', () => {
    expect(Math.min(...around(0.048).far)).toBeGreaterThan(0.05);
    expect(Math.max(...around(0.03).far)).toBeCloseTo(0.04, 6);
  });

  it('stays with the forearm where it is open and with the hand where it ends, so that a hand that bends does not take it off the arm', () => {
    const { joints, weights } = around(0.03);
    const ofForearm = (row: number): number => {
      const i = row * 24 * 4;
      const c = [0, 1, 2, 3].find((k) => joints[i + k] === 4 && (weights[i + k] as number) > 0);
      return c === undefined ? 0 : (weights[i + c] as number) / 255;
    };
    expect(ofForearm(0)).toBeGreaterThan(0.8);
    expect(ofForearm(3)).toBe(0);
    for (let i = 0; i < weights.length; i += 4)
      expect([0, 1, 2, 3].reduce((sum, c) => sum + (weights[i + c] as number), 0)).toBe(255);
  });
});
