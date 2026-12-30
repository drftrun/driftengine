import { readDrft, writeDrft } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { levelOf } from './levelFile.ts';
import type { LightPlan } from './levelFile.ts';
import { sheet } from '../test/rooms.ts';

const asset = readDrft(
  writeDrft({ head: { name: 'floor' }, meshes: [sheet([0, 0, 0], [0, 0, 1], [1, 0, 0])] }),
);
const said = (plan: unknown) => () => levelOf(asset, plan as LightPlan, () => null);

test('A WORD NOBODY KNOWS IN A PLAN IS TOLD, and what is known in its place: a sky with a colour would be a black one', () => {
  expect(said({ sky: { color: [0.6, 0.7, 0.9] } })).toThrow('"color" in sky');
  expect(said({ sky: { color: [0.6, 0.7, 0.9] } })).toThrow('above, below, picture');
  expect(said({ suns: { toward: [0, 1, 0] } })).toThrow('"suns"');
  expect(said({ sun: { direction: [0, 1, 0], color: [1, 1, 1] } })).toThrow('"direction" in sun');
  expect(
    said({
      lamps: [{ x: 0, y: 2, z: 0, r: 1, g: 1, b: 1, radius: 5, sourceRadius: 0.05, groups: 'a' }],
    }),
  ).toThrow('"groups" in lamps');
  expect(said({ meshes: { 'floor*': { fine: 2 } } })).toThrow('"fine" in meshes');
  expect(said({ falloff: 'inverse-square' })).toThrow('"smooth" or "inverseSquare"');
});

test('and everything a plan can say is let by', () => {
  const plan: LightPlan = {
    sun: { toward: [0, 1, 0], color: [1, 1, 1], angle: 1, bake: 'whole' },
    sky: { above: [1, 1, 1], below: [0, 0, 0] },
    lamps: [
      {
        x: 0,
        y: 2,
        z: 0,
        r: 1,
        g: 1,
        b: 1,
        radius: 5,
        sourceRadius: 0.05,
        group: 'a',
        bake: 'whole',
        coneInnerDeg: 20,
        coneOuterDeg: 30,
        dirX: 0,
        dirY: -1,
        dirZ: 0,
      },
    ],
    openings: [{ middle: [0, 1, 0], across: [1, 0, 0], along: [0, 1, 0] }],
    falloff: 'inverseSquare',
    fileLamps: 1,
    meshes: { '*': { density: 2, role: 'lit', layout: 'charts' } },
    glow: { lamp: 2 },
  };
  expect(levelOf(asset, plan, () => null).scene.lamps).toHaveLength(1);
});
