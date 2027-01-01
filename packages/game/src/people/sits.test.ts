/** Somebody on a seat has a hand on each thigh. They were held a hand's breadth over it, which no number said and a picture did. */
import { Skeleton, createPose } from '@driftengine/animation';
import { expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { personLook } from './look.ts';
import type { Look } from './look.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { personBytes } from './real/bytes.ts';
import { realFigureOf } from './real/figure.ts';
import { readPerson } from './real/file.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

/** How wide a place is that a hand is held against what is under it, in metres. */
const CELL = 0.012;
const cell = (x: number, z: number): string => `${Math.round(x / CELL)} ${Math.round(z / CELL)}`;

/** Somebody on a seat: where each of their points is, which joint has the most of it, and what it is of. */
async function seated(of: Partial<Look>) {
  const look = personLook(of);
  const figure =
    look.body === 'real' ? realFigureOf(readPerson(await personBytes()), look, 1) : figureOf(look);
  const { mesh, rig, zones } = figure;
  const names: readonly string[] = figure.real?.names ?? JOINTS;
  const told = createPlaced(createPose(JOINTS.length));
  playMotion(rig, 'sit', 0, told);
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  skeleton.applyPose(told.pose);

  /* A finger's end goes with its hand, and the rest of what only a real one has is none of this. */
  const carrier = names.map((name, j) =>
    j < JOINTS.length ? j : indexOf(name.startsWith('left') ? 'leftHand' : 'rightHand'),
  );
  const { positions, joints = [], weights = [], indices } = mesh;
  const zone: string[] = [];
  for (const run of zones)
    for (let i = run.from; i < run.from + run.count; i += 1) zone[indices[i] as number] = run.zone;
  return Array.from({ length: positions.length / 3 }, (_, v) => {
    const at: [number, number, number] = [0, 0, 0];
    let [most, whose] = [0, -1];
    for (let k = v * 4; k < v * 4 + 4; k += 1) {
      const w = weights[k] as number;
      if (w === 0) continue;
      const j = carrier[joints[k] as number] as number;
      if (w > most)
        [most, whose] = [w, /Eye|Lid|hair/.test(names[joints[k] as number] as string) ? -1 : j];
      for (let c = 0; c < 3; c += 1)
        at[c] =
          (at[c] as number) +
          w *
            ((skeleton.palette[j * 16 + c] as number) * (positions[v * 3] as number) +
              (skeleton.palette[j * 16 + 4 + c] as number) * (positions[v * 3 + 1] as number) +
              (skeleton.palette[j * 16 + 8 + c] as number) * (positions[v * 3 + 2] as number) +
              (skeleton.palette[j * 16 + 12 + c] as number));
    }
    return { at, whose, zone: zone[v] };
  });
}

/** The highest of some points in each place, and in those beside it. */
function highest(of: readonly { at: readonly [number, number, number] }[]): Map<string, number> {
  const top = new Map<string, number>();
  for (const {
    at: [x, y, z],
  } of of)
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) {
        const key = cell(x + a * CELL, z + b * CELL);
        top.set(key, Math.max(top.get(key) ?? -Infinity, y));
      }
  return top;
}

it.each<[string, Partial<Look>]>([
  ['a simple one', {}],
  ['a slim one', { body: 'real', build: 0, figure: 1 }],
  ['a heavy one', { body: 'real', build: 1 }],
  ['a tall one', { body: 'real', height: 1.95 }],
])('LAY THEIR HANDS ON THEIR THIGHS WHERE THEY SIT: %s', async (_, of) => {
  const points = await seated(of);
  for (const side of ['left', 'right'] as const) {
    const hand = [indexOf(`${side}Hand`), indexOf(`${side}Fingers`)];
    const palm = points.filter(({ whose }) => hand.includes(whose));
    const thigh = highest(points.filter(({ whose }) => whose === indexOf(`${side}UpperLeg`)));
    const over = palm.flatMap(({ at: [x, y, z] }) => {
      const top = thigh.get(cell(x, z));
      return top === undefined ? [] : [y - top];
    });
    /* All but a finger's width of it is over the thigh, and the lowest of it touches: no deeper than cloth gives way. */
    expect(over.length / palm.length, side).toBeGreaterThan(0.85);
    expect(Math.min(...over), side).toBeLessThan(0.012);
    expect(Math.min(...over), side).toBeGreaterThan(-0.025);
  }
});

it.each<[string, Partial<Look>]>([
  ['a slim one', { build: 0, figure: 1 }],
  ['one of ordinary build', {}],
  ['a heavy one', { build: 1 }],
])(
  'HAVE THE FRONT OF A LONG COAT LIE ON THEIR THIGHS and under their hands, and not stand over both: %s',
  async (_, of) => {
    const points = await seated({ body: 'real', top: 'coat', hangs: 'legs', ...of });
    for (const side of ['left', 'right'] as const) {
      const leg = indexOf(`${side}UpperLeg`);
      const trousers = points.filter(({ whose, zone }) => whose === leg && zone === 'bottoms');
      /* Along the top of it: to its sides a coat hangs down. */
      const isOnTop = ({ at: [x, , z] }: (typeof points)[number]): boolean => {
        const beside = trousers.filter(({ at }) => Math.abs(at[2] - z) < 0.015);
        const middle = beside.reduce((sum, { at }) => sum + at[0], 0) / beside.length;
        return Math.abs(x - middle) < 0.035;
      };
      const thigh = highest(trousers.filter(isOnTop));
      const coat = highest(
        points.filter((one) => one.whose === leg && one.zone === 'top' && isOnTop(one)),
      );
      /* What is a hand and more under the top of a thigh is its back, which hangs from the seat. */
      const over = [...coat]
        .flatMap(([key, y]) => (thigh.has(key) ? [y - (thigh.get(key) as number)] : []))
        .filter((far) => far > -0.08)
        .sort((a, b) => a - b);
      expect(over.length, side).toBeGreaterThan(60);
      /* It was seven to eleven centimetres over them. */
      expect(over[over.length >> 1], side).toBeLessThan(0.042);
      /* And next to nothing of a leg is out through it. */
      expect(over[Math.floor(over.length * 0.06)], side).toBeGreaterThan(-0.004);
    }
  },
);
