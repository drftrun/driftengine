import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { heldLike } from './heldLike.ts';

const mesh = (
  at: readonly number[][],
  faces: readonly number[],
  more: Partial<MeshData> = {},
): MeshData =>
  ({
    positions: new Float32Array(at.flat()),
    normals: new Float32Array(at.flatMap(() => [0, 1, 0])),
    colors: new Float32Array(at.length * 3),
    emissive: new Float32Array(at.length),
    indices: new Uint32Array(faces),
    ...more,
  }) as MeshData;
/** A skin a metre wide that joint 2 holds on its left and joint 5 on its right. */
const SKIN = mesh(
  [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [0, 0, 1],
  ],
  [0, 2, 1, 0, 3, 2],
  {
    joints: new Float32Array([2, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, 2, 0, 0, 0]),
    weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
  },
);

it('A CORNER IS HELD AS THE PLACE ON THE FACE UNDER IT IS, and not as the corner that is nearest', () => {
  const shoe = heldLike(
    mesh(
      [
        [0.25, 0.02, 0.5],
        [0.4, 0.05, 0.3],
        [0.9, 0.2, 0.6],
      ],
      [0, 1, 2],
    ),
    [SKIN],
  );
  [0.25, 0.4, 0.9].forEach((x, i) => {
    const own = new Map(
      [...shoe.joints!.subarray(i * 4, i * 4 + 4)].map((j, k) => [j, shoe.weights![i * 4 + k]!]),
    );
    expect(own.get(5), `${x} along`).toBeCloseTo(x, 5);
    expect(own.get(2), `${x} along`).toBeCloseTo(1 - x, 5);
  });
});

it('WHAT LIES SOMEWHERE ELSE IS REFUSED WITH HOW MUCH OF IT DOES', () => {
  expect(() =>
    heldLike(
      mesh(
        [
          [0.5, 0, 0.5],
          [3, 0, 0],
          [3, 0, 1],
        ],
        [0, 1, 2],
      ),
      [SKIN],
    ),
  ).toThrow(/2 of its corners/);
});
