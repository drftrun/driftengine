import type { MeshData } from '@driftengine/drft';
import { describe, expect, it } from 'vitest';

import { mixedPieces, refuseMixed, saidRigid } from './rigidParts.ts';

/** Two triangles that share an edge by standing in the same places with vertices of their own, and one far away. */
const PLATES: MeshData = {
  positions: new Float32Array([
    0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0,
  ]),
  normals: new Float32Array(27),
  colors: new Float32Array(27),
  emissive: new Float32Array(9),
  indices: new Uint32Array([0, 1, 2, 3, 5, 4, 6, 7, 8]),
};
const NAMES = ['chest', 'collar', 'arm'];
/** Each vertex wholly by one joint, but for those that say otherwise. */
const held = (
  by: readonly number[],
  more: Readonly<Record<number, readonly [number, number]>> = {},
): MeshData => {
  const joints = new Float32Array(36);
  const weights = new Float32Array(36);
  by.forEach((j, v) => {
    joints[v * 4] = j;
    weights[v * 4] = 1;
    const other = more[v];
    if (other === undefined) return;
    joints[v * 4 + 1] = other[0];
    weights[v * 4 + 1] = other[1];
    weights[v * 4] = 1 - other[1];
  });
  return { ...PLATES, joints, weights };
};

describe('a part that says it is rigid', () => {
  it('MAY BE MANY PIECES ON MANY BONES, each held by one of them alone', () => {
    expect(mixedPieces(held([2, 2, 2, 2, 2, 2, 0, 0, 0]), NAMES)).toEqual([]);
    expect(mixedPieces(PLATES, NAMES)).toEqual([]);
    expect(() => refuseMixed(held([1, 1, 1, 1, 1, 1, 2, 2, 2]), NAMES, 'it')).not.toThrow();
  });

  it('IS REFUSED WHERE A VERTEX IS SHARED OR A PIECE IS HELD BY TWO, seen across a seam, with where and by whom', () => {
    const shared = held([2, 2, 2, 2, 2, 2, 0, 0, 0], { 7: [1, 0.32] });
    expect(mixedPieces(shared, NAMES)).toEqual([{ vertex: 6, held: ['chest', 'collar'] }]);
    expect(() => refuseMixed(shared, NAMES, 'gltf: "plate"')).toThrow(
      /gltf: "plate".*a piece of it is held by more than one.*5\.000, 0\.000, 0\.000 by chest, collar/,
    );
    /* Each triangle wholly by one, and the two of them one plate: only the places they stand in say so. */
    const torn = held([2, 2, 2, 1, 1, 1, 0, 0, 0]);
    expect(mixedPieces(torn, NAMES)).toEqual([{ vertex: 0, held: ['arm', 'collar'] }]);
  });

  it('is said with a property and with nothing else', () => {
    expect([{ drift_rigid: true }, { drift_rigid: 1 }].map(saidRigid)).toEqual([true, true]);
    expect(
      [undefined, null, {}, { rigid: true }, { drift_rigid: false }, { drift_rigid: 0 }].map(
        saidRigid,
      ),
    ).toEqual(Array(6).fill(false));
  });
});
