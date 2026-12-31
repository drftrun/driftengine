import {
  BodyTouch,
  Skeleton,
  bakeSolid,
  farFrom,
  fitPair,
  handOn,
  personHands,
} from '@driftengine/animation';
import { MeshBuilder } from '@driftengine/core';
import type { PairSide } from '@driftengine/animation';
import { personModel } from '@driftengine/game';
import { writeDrft } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { bodyIn } from './body.ts';
import type { Body } from './body.ts';
import { pairFaults, posed } from './pair.ts';
import { ENGINE, makeClip, recordingIn } from './make.ts';

const home = mkdtempSync(path.join(tmpdir(), 'pair-'));
let small: PairSide;
let large: PairSide;
const people: Body[] = [];
beforeAll(async () => {
  const recording = await recordingIn(ENGINE, home);
  const [a, b] = await Promise.all(
    [
      { height: 1.58, figure: 0.8 },
      { height: 1.92, build: 0.9 },
    ].map(async (look, i) => {
      const { notes: _, ...model } = await personModel(
        { body: 'simple', top: 'none', shoes: 'none', hair: 'none', ...look },
        { solid: false, png: () => new Uint8Array() },
      );
      writeFileSync(path.join(home, `${i}.drft`), new Uint8Array(writeDrft(model)));
      const plain = await bodyIn(`${i}.drft`, home, undefined, false);
      /* Solid by cells of two centimetres, once: what an arm is to go round is ten times that. */
      const { joints, inverseBind } = plain.skin;
      const solid = bakeSolid(
        model.meshes.filter((one): one is MeshData => 'joints' in one),
        {
          parents: joints.map(({ parent }) => parent),
          names: joints.map(({ name }) => name),
          cell: 0.02,
        },
      );
      const body = {
        ...plain,
        touch: new BodyTouch(
          new Skeleton(joints, inverseBind),
          solid,
          personHands(joints, plain.rest, plain.person),
          { limits: plain.limits },
        ),
      };
      people[i] = body;
      const { clip } = makeClip(
        'stand',
        { recording: ENGINE, clip: 'stand', settles: false, calm: 0, loops: true, fit: false },
        recording,
        body,
      );
      return {
        clip: { ...clip, durationSec: 1 },
        skeleton: body.touch.skeleton,
        rest: body.rest,
        person: body.person,
        touch: body.touch,
        limits: body.limits,
      };
    }),
  );
  [small, large] = [a!, b!];
}, 90_000);
afterAll(() => rmSync(home, { recursive: true, force: true }));

test('A HAND IS ON A SHOULDER WHOEVER THE TWO ARE, and neither is in the other', () => {
  /* The small one's hand on the large one here, and the large one's arms round the small one below. */
  for (const [one, two] of [[small, large]] as const) {
    /* Face to face, half a metre between their middles, which is too near for the large one. */
    const { off, before, after, apart, clips } = fitPair(one, two, {
      place: [0, 0.34, Math.PI],
      holds: [
        {
          by: 0,
          hand: 'right',
          on: 'leftUpperArm',
          along: 0.12,
          from: [0.5, 0.6, 0.5],
          fingers: [0, 0.4, -1],
          starts: 0.4,
        },
      ],
      rate: 15,
    });
    expect(off[0]).toBeLessThan(0.03);
    expect(after).toBeLessThanOrEqual(before + 1e-6);
    expect(after).toBeLessThan(0.05);
    if (before > 0.05) expect(apart).toBeGreaterThan(0.01);
    expect(clips[0].durationSec).toBeCloseTo(1, 1);
    expect(clips[1].tracks.length).toBeGreaterThan(5);
  }
  expect(() => fitPair(small, small, { place: [0, 1, 0] })).toThrow(/a skeleton and a touch each/);
}, 60_000);

test('BOTH ARMS GO ROUND WHOEVER IT IS, AND NOT THROUGH THEM: across somebody small, whom their forearms would go through', () => {
  for (const [one, two] of [[large, small]] as const) {
    const { off, inside } = fitPair(one, two, {
      place: [0, 0.34, Math.PI],
      holds: (['left', 'right'] as const).map((hand) => ({
        by: 0,
        hand,
        on: 'chest',
        along: 0.3,
        from: [0, 0, -1],
        starts: 0.3,
        ends: 0.8,
      })),
      rate: 15,
    });
    for (const one of off) expect(one).toBeLessThan(0.03);
    for (const { hand, arm } of inside) {
      expect(hand).toBeLessThan(0.02);
      /* Nine and seventeen millimetres, and eight centimetres where nothing asks how deep a forearm is. */
      expect(arm).toBeLessThan(0.03);
    }
  }
}, 60_000);

test('A PALM LIES ON THE SKIN THAT IS SEEN, pressed in by a few millimetres: a body made solid is thicker behind a shoulder whose arm has come down', () => {
  const place = [0, 0.34, Math.PI] as const;
  const drawnOf = ({ model }: Body): MeshData[] =>
    model.meshes.filter((one): one is MeshData => 'joints' in one && one.joints !== undefined);
  const [one, two] = [
    { ...large, drawn: drawnOf(people[1]!) },
    { ...small, drawn: drawnOf(people[0]!) },
  ];
  const holds = (['left', 'right'] as const).map((hand) => ({
    by: 0 as const,
    hand,
    on: 'chest',
    along: 0.3,
    from: [0, 0, -1] as const,
    starts: 0.3,
    ends: 0.8,
  }));
  const { clips, inside } = fitPair(one, two, { place, holds, rate: 15 });
  for (const { hand } of inside) expect(hand).toBeLessThan(0.006);
  const { joints } = people[1]!;
  const under = (joint: number, top: number): boolean => {
    for (let j = joint; j >= 0; j = joints[j]!.parent) if (j === top) return true;
    return false;
  };
  for (const t of [0.35, 0.55, 0.75]) {
    const theirs = posed(people[0]!, clips[1], t, place, 0);
    const mine = posed(people[1]!, clips[0], t, [0, 0, 0], 0);
    const far = theirs.map((mesh) => farFrom(mesh, 0.05));
    for (const { hand } of holds) {
      const top = joints.findIndex(({ name }) => name === `${hand}Hand`);
      let near = Infinity;
      drawnOf(people[1]!).forEach((mesh, m) => {
        for (let v = 0; v < mesh.positions.length / 3; v += 1) {
          let share = 0;
          for (let q = 0; q < 4; q += 1)
            if (under(mesh.joints![v * 4 + q]!, top)) share += mesh.weights![v * 4 + q]!;
          if (share < 0.6) continue;
          const [x, y, z] = mine[m]!.positions.subarray(v * 3, v * 3 + 3);
          near = Math.min(near, ...far.map((of) => of(x!, y!, z!)));
        }
      });
      expect(near, `${hand} at ${t}`).toBeLessThan(0);
      expect(near, `${hand} at ${t}`).toBeGreaterThan(-0.007);
    }
  }
}, 90_000);

test('A LEG IN THE OTHER STOPS A BAKE, by whose and which and how deep, and is let by where it is meant so', () => {
  const leg = (
    by: 0 | 1,
    side: 'left' | 'right',
    before: number,
    after: number,
    joint: string,
  ) => ({
    by,
    leg: side,
    before,
    after,
    joint,
    when: 0.4,
  });
  const fitted = {
    off: [0.001],
    inside: [{ hand: 0.05, arm: 0.01 }],
    after: 0.02,
    legs: [
      leg(0, 'left', 0, 0, ''),
      leg(0, 'right', 0.119, 0.102, 'shin.R'),
      leg(1, 'left', 0.06, 0.028, 'thigh.L'),
      leg(1, 'right', 0, 0, ''),
    ],
  };
  const how = {
    holds: [{ by: 0 as const, hand: 'left' as const, on: 'chest', from: [0, 0, -1] as const }],
  };
  const joints = [{ left: { hand: 'hand.L', forearm: 'fore.L' } }, {}] as never;
  expect(pairFaults('kneel', { ...how, one: {}, two: {} } as never, fitted, joints)).toEqual([
    'kneel: the left hand of the first is 50 mm in whom it holds',
    'kneel: the right leg of the first is 102 mm in the second at 0.40 s, by its "shin.R"',
  ]);
  /* Each by the joint that is named, as everything else of a clip is let by. */
  const lets = { ...how, one: { except: ['shin.R'] }, two: {} } as never;
  expect(pairFaults('kneel', lets, fitted, joints)).toEqual([
    'kneel: the left hand of the first is 50 mm in whom it holds',
  ]);
  const both = { ...how, one: { except: ['shin.R', 'hand.L'] }, two: {} } as never;
  expect(pairFaults('kneel', both, fitted, joints)).toEqual([]);
});

test('A HAND ON A TABLE HAS FIVE FINGERS, and no joint that stands for all of them is one: thumb and fingers of a broad man and a slight woman are on it alike', async () => {
  const table = new MeshBuilder().addBox([0, 0, 0], [0.15, 0.05, 0.25], [1, 1, 1]).build();
  for (const [look, solid] of [
    [{ height: 1.88, build: 1, figure: 0 }, false],
    [{ height: 1.6, build: 0, figure: 1 }, false],
    /* And one whose file has all fingers as one part, which is told by their bones and how thick they are. */
    [{ height: 1.88, build: 1, figure: 0 }, true],
  ] as const) {
    const { notes: _, ...model } = await personModel(
      { body: 'real', hair: 'none', ...look },
      { fineness: 1, solid, levels: false, face: false, png: () => new Uint8Array() },
    );
    writeFileSync(path.join(home, 'hand.drft'), new Uint8Array(writeDrft(model)));
    const { joints, rest, person, touch } = await bodyIn('hand.drft', home);
    for (const side of ['left', 'right'] as const) {
      const { gaps, deep } = handOn({ joints, rest, person, solid: touch!.solid }, side, table, {
        at: [0, 0.05, 0],
        palm: [0, -1, 0],
        fingers: [0, 0, 1],
      });
      expect(gaps.map(({ finger }) => finger.replace(side, ''))).toEqual([
        'Index1',
        'Middle1',
        'Ring1',
        'Pinky1',
        'Thumb1',
      ]);
      for (const { finger, mm } of gaps) {
        expect(mm, `${finger} of ${look.height}`).toBeGreaterThan(-3);
        expect(mm, `${finger} of ${look.height}`).toBeLessThan(3);
      }
      expect(deep).toBeLessThan(5);
    }
  }
}, 90_000);

test('A BLOW THAT IS OFF IS TOLD BY WHAT AND WHEN, and one that missed as it was recorded as that', () => {
  const fitted = { off: [], inside: [], legs: [], after: 0, landed: [0.01, 0.09, Number.NaN] };
  const lands = [
    { by: 0, joint: 'rightHand', at: 0.5 },
    { by: 1, joint: 'leftFoot', at: 1.25 },
    { by: 0, joint: 'hips', at: 2 },
  ] as const;
  const joints = [{}, {}] as never;
  expect(pairFaults('throw', { lands, one: {}, two: {} } as never, fitted, joints)).toEqual([
    'throw: the "leftFoot" of the second at 1.25 s is 90 mm from where it landed',
    'throw: the "hips" of the first at 2.00 s lands on nobody as it was recorded, and is left as it is',
  ]);
  const lets = { lands, one: { except: ['hips'] }, two: { except: ['leftFoot'] } } as never;
  expect(pairFaults('throw', lets, fitted, joints)).toEqual([]);
});
