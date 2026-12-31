import { bindPose } from '@driftengine/animation';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { sightOf } from './wornSight.ts';

const skin = {
  joints: [{ name: 'all', parent: -1 }],
  inverseBind: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
} as DrftSkin;
/** A square a metre wide that looks along +z, so far ahead. */
const wall = (z: number, half = 0.5): MeshData =>
  ({
    positions: new Float32Array([
      -half,
      1 - half,
      z,
      half,
      1 - half,
      z,
      half,
      1 + half,
      z,
      -half,
      1 + half,
      z,
      0,
      1,
      z,
    ]),
    normals: new Float32Array(15).fill(0),
    joints: new Float32Array(20),
    weights: new Float32Array(20).map((_, i) => (i % 4 === 0 ? 1 : 0)),
    indices: new Uint32Array([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]),
  }) as unknown as MeshData;

test('A FAULT IS LOOKED AT STRAIGHT ON, and past what is before it', () => {
  const rest = bindPose(skin.joints, skin.inverseBind);
  const fault = { at: [0, 1, 0] as const, clip: 'none', seconds: 0 };
  const open = sightOf(skin, rest, [{ name: 'cloth', mesh: wall(0) }], [], fault);
  expect(open.toward).toEqual([0, 1, 0]);
  expect(open.eye[2]).toBeCloseTo(0.62, 5);
  /* Half a metre of something a hand's breadth ahead of it: from the side, and still from before it. */
  const hidden = sightOf(
    skin,
    rest,
    [
      { name: 'cloth', mesh: wall(0) },
      { name: 'arm', mesh: wall(0.1, 0.12) },
    ],
    [],
    fault,
  );
  const [x, y, z] = hidden.eye.map((v, c) => v - hidden.toward[c]!) as [number, number, number];
  expect(z).toBeGreaterThan(0.05);
  /* Where it goes past the arm it is beyond its edge. */
  expect(Math.max(Math.abs(x), Math.abs(y)) * (0.1 / z)).toBeGreaterThan(0.119);
});

test('AND NEVER FROM UNDER THE FLOOR: a hem that looks down at an ankle is seen from beside it', () => {
  const rest = bindPose(skin.joints, skin.inverseBind);
  /* A square that faces down, a hand's breadth over the lowest place there is of them. */
  const hem = {
    ...wall(0),
    positions: new Float32Array([
      -0.1, 0.1, -0.1, 0.1, 0.1, -0.1, 0.1, 0.1, 0.1, -0.1, 0.1, 0.1, 0, 0.1, 0,
    ]),
  } as MeshData;
  const sole = {
    ...wall(3),
    positions: wall(3).positions.map((x, i) => (i % 3 === 1 ? 0 : x)),
  } as MeshData;
  const { eye } = sightOf(
    skin,
    rest,
    [
      { name: 'cloth', mesh: hem },
      { name: 'skin', mesh: sole },
    ],
    [],
    { at: [0, 0.1, 0], clip: 'none', seconds: 0 },
  );
  expect(eye[1]).toBeGreaterThan(0.05);
});
