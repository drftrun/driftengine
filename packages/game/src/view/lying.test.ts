/**
 * Whoever lies on the ground lies on it: told by where their own skin is once they are posed, and not by the thicknesses that put them there.
 *
 * Reported as a fighter who hovers when she is down. Her hips were nine centimetres off the ground, her feet nineteen and her head twenty-four;
 * and one knocked out had his head sixteen under it, since a skeleton has no bone for a skull.
 */
import { Skeleton, createPose } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { beforeAll, describe, expect, it } from 'vitest';

import { enter, fighterOf } from '../fight/fighter.ts';
import { figureOf } from '../people/figure.ts';
import type { Figure } from '../people/figure.ts';
import { ORDINARY } from '../people/look.ts';
import { playMotion } from '../people/playMotion.ts';
import { createPlaced } from '../people/posture.ts';
import { personBytes } from '../people/real/bytes.ts';
import { realFigureOf } from '../people/real/figure.ts';
import { readPerson } from '../people/real/file.ts';
import { JOINTS, SKELETON_JOINTS } from '../people/rig.ts';
import type { JointName, Rig } from '../people/rig.ts';
import { createProject } from '../project/create.ts';
import type { ProjectData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { KnockedOut } from './knockedOut.ts';

const people = new Map<string, Figure>();
beforeAll(async () => {
  const file = readPerson(await personBytes());
  const real = (figure: number, build: number): Figure =>
    realFigureOf(file, { ...ORDINARY, body: 'real', figure, build, hair: 'none' }, 0);
  people.set('a man', real(0, 0));
  people.set('a woman', real(1, 0));
  people.set('somebody heavy', real(1, 1));
  people.set('a simple person', figureOf(ORDINARY));
});

/** How high the lowest skin of each part is, in centimetres. What a finger or an eye holds goes with its hand and its head. */
function heights({ rig, mesh, real }: Figure, pose: Pose): (part: JointName) => number {
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  skeleton.applyPose(pose);
  const { palette } = skeleton;
  const carrier = (j: number): number => {
    const name = real?.names[j] ?? '';
    if (j < JOINTS.length) return j;
    return JOINTS.indexOf(
      /Eye|Lid/.test(name) ? 'head' : name.startsWith('left') ? 'leftHand' : 'rightHand',
    );
  };
  const low = new Array<number>(JOINTS.length).fill(Infinity);
  const { positions, joints = [], weights = [] } = mesh;
  for (let v = 0; v < positions.length / 3; v += 1) {
    let [y, most, whose] = [0, 0, 0];
    for (let k = v * 4; k < v * 4 + 4; k += 1) {
      const weight = weights[k] as number;
      if (weight <= 0) continue;
      const j = carrier(joints[k] as number);
      const row = [1, 5, 9, 13].map((c) => palette[j * 16 + c] as number) as [
        number,
        number,
        number,
        number,
      ];
      y +=
        weight *
        (row[0] * (positions[v * 3] as number) +
          row[1] * (positions[v * 3 + 1] as number) +
          row[2] * (positions[v * 3 + 2] as number) +
          row[3]);
      if (weight > most) [most, whose] = [weight, j];
    }
    low[whose] = Math.min(low[whose] as number, y * 100);
  }
  return (part) => low[JOINTS.indexOf(part)] as number;
}
const RESTS = ['hips', 'chest', 'head', 'leftFoot', 'rightFoot', 'leftLowerArm'] as const;
const PARTS = JOINTS.filter((part) => !/Fingers|Toe/.test(part));
const ENDS = /Hand|Foot/;

function posed(rig: Rig, motion: string, seconds: number): Pose {
  const placed = createPlaced(createPose(JOINTS.length));
  playMotion(rig, motion, seconds, placed);
  return placed.pose;
}

describe('somebody who is down', () => {
  it('LIES ON THE GROUND, with their head, their back, their hips, an arm and both feet, whoever they are', () => {
    for (const [who, one] of people) {
      const at = heights(one, posed(one.rig, 'lie', 1));
      const all = PARTS.map(at);
      expect([who, Math.min(...all) > -1.5, Math.min(...all) < 1]).toEqual([who, true, true]);
      for (const part of RESTS) expect([who, part, at(part) < 7]).toEqual([who, part, true]);
    }
  });

  it('is put there by their own skin: without knowing it a stout one is in the ground', () => {
    const stout = people.get('a simple person') as Figure;
    const low = (rig: Rig): number => Math.min(...PARTS.map(heights(stout, posed(rig, 'lie', 1))));
    expect(low({ ...stout.rig, support: undefined })).toBeLessThan(-3);
    expect(low(stout.rig)).toBeGreaterThan(-1);
  });

  it('and whoever stands is not touched by it', () => {
    const { rig } = people.get('a man') as Figure;
    for (const motion of ['stand', 'guard', 'walk', 'crouch', 'sit', 'jab'])
      for (const seconds of [0, 0.1, 0.25])
        expect(posed(rig, motion, seconds)).toEqual(
          posed({ ...rig, support: undefined }, motion, seconds),
        );
  });
});

const UPRIGHT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** Somebody knocked out by a blow from one side, and how they lie four seconds after it. */
function fell({ rig }: Figure, vx: number, vz: number): Pose {
  const empty = createProject('Fight');
  const { start } = empty.game;
  const of = (x: number) => ({
    name: 'Somebody',
    position: [x, 0, 0] as [number, number, number],
    components: { person: {}, fighter: { control: 'nobody', knockedOut: 'limp' } },
  });
  const project: ProjectData = {
    ...empty,
    scenes: {
      [start]: {
        ...(empty.scenes[start] as ProjectData['scenes'][string]),
        entities: {
          ana: of(-1),
          ben: of(1),
          match: { name: 'Match', components: { match: { opening: 0.1, fallen: 400 } } },
        },
      },
    },
  };
  const play = new Play({ project, scene: start, model: () => undefined });
  play.settle();
  const ana = play.find('ana') as Thing;
  const out = new KnockedOut(rig);
  const guard = posed(rig, 'guard', 0);
  let shown = guard;
  const step = (n: number): void => {
    for (let i = 0; i < n; i += 1) {
      play.step(NO_INPUT);
      shown = out.follow(play, ana, guard, UPRIGHT);
    }
  };
  step(20);
  const fighter = fighterOf(play, ana);
  enter(fighter, 'down', 60);
  Object.assign(fighter, { health: 0, vx, vz });
  step(240);
  return shown;
}

describe('somebody knocked out', () => {
  it('LIES ON THE GROUND AND NOT IN IT, their head least of all, whichever way they were thrown', () => {
    for (const who of ['a man', 'a woman'])
      for (const [vx, vz] of [
        [-6, 0],
        [6, 0],
        [0, 6],
        [0, -6],
      ] as const) {
        const one = people.get(who) as Figure;
        const at = heights(one, fell(one, vx, vz));
        expect([who, vx, vz, at('head') > -2]).toEqual([who, vx, vz, true]);
        /* A hand and a foot are thin and stand off a bone's end, so those give more. Of seventy-two such falls the deepest is four and a half, and a tenth of a millimetre in how they stood is another fall. */
        const [body, ends] = [PARTS.filter((part) => !ENDS.test(part)), PARTS].map((parts) =>
          Math.min(...parts.map(at)),
        ) as [number, number];
        expect([who, vx, vz, body > -5, ends > -8, ends < 1]).toEqual([
          who,
          vx,
          vz,
          true,
          true,
          true,
        ]);
      }
  });
});
