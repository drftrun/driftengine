/** Pieces of a model whose triangles were wound the other way from what they join. */
import { describe, expect, it } from 'vitest';
import type { MeshData } from '@driftengine/drft';
import type { DrftMaterial } from '@driftengine/drft';
import { bakeModel } from './bake/model.ts';
import { woundAgainst } from './winding.ts';

type Piece = Pick<MeshData, 'positions' | 'indices'>;
/** A strip along +X of `many` squares between z = `z` and `z + 1`, on the ground and facing up, or down where it is flipped. No two squares share a corner. */
function strip(many: number, z: number, isFlipped = false): Piece {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < many; i += 1) {
    const o = i * 4;
    positions.push(i, 0, z, i + 1, 0, z, i + 1, 0, z + 1, i, 0, z + 1);
    indices.push(
      ...(isFlipped ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]),
    );
  }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}

describe('a piece wound against what it joins', () => {
  it('IS FOUND, WITH HOW LARGE IT IS AND WHERE, though it is a mesh of its own and shares no corner with the rest', () => {
    const found = woundAgainst([strip(6, 0), strip(2, 1, true)]);
    /* Two squares of four triangles lie along two of the six: two edges between the two pieces. */
    expect(found).toMatchObject({ edges: 2, triangles: 4, mesh: 1 });
    /* And what there is to compare: eleven edges between and across six squares, three of two, and the two where they meet. */
    expect(found?.shared).toBe(11 + 3 + 2);
    const [x, y, z] = found?.at ?? [NaN, NaN, NaN];
    expect([x > 0 && x < 2, y, z]).toEqual([true, 0, 1]);
  });

  it('is the smaller of the two, whichever comes first', () => {
    expect(woundAgainst([strip(2, 1, true), strip(6, 0)])).toMatchObject({ mesh: 0, triangles: 4 });
  });

  it('IS NOTHING WHERE ALL OF IT FACES ONE WAY, in or out', () => {
    expect(woundAgainst([strip(6, 0), strip(6, 1)])).toBeNull();
    expect(woundAgainst([strip(6, 0, true), strip(6, 1, true)])).toBeNull();
    expect(woundAgainst([])).toBeNull();
  });

  it('is found by where corners are and not by which they are: a hair apart is one place, and a millimetre is not', () => {
    const moved = (by: number): Piece => {
      const { positions, indices } = strip(2, 1, true);
      return { positions: positions.map((v) => v + by), indices };
    };
    expect(woundAgainst([strip(6, 0), moved(2e-7)])?.edges).toBe(2);
    expect(woundAgainst([strip(6, 0), moved(1e-3)])).toBeNull();
  });

  it('SAYS NOTHING OF WHAT HAS TWO SIDES ON PURPOSE, or of where three pieces meet', () => {
    /* A leaf: the same square twice, once for each side of it. */
    expect(woundAgainst([strip(3, 0), strip(3, 0, true)])).toBeNull();
    /* A fin that stands on a seam of the ground: three triangles at one edge, and no two of them are each other's neighbour. */
    const fin: Piece = {
      positions: Float32Array.from([1, 0, 0, 1, 0, 1, 1, 1, 0]),
      indices: Uint32Array.from([0, 1, 2]),
    };
    expect(woundAgainst([strip(3, 0), fin])).toBeNull();
    /* A triangle that is a line has no side to be on. */
    const line: Piece = {
      positions: Float32Array.from([0, 0, 1, 1, 0, 1, 1, 0, 1]),
      indices: Uint32Array.from([0, 1, 2]),
    };
    expect(woundAgainst([strip(3, 0), line])).toBeNull();
  });
});

describe('a bake of one', () => {
  const said = async (isDoubleSided: boolean): Promise<string[]> => {
    const meshes = [strip(6, 0), strip(2, 1, true)].map(({ positions, indices }) => ({
      positions,
      indices,
      normals: new Float32Array(positions.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      colors: new Float32Array(positions.length).fill(1),
      emissive: new Float32Array(positions.length / 3),
    }));
    const materials = ['skin', 'lining'].map(
      (name) => ({ name, normalMap: -1, doubleSided: isDoubleSided }) as unknown as DrftMaterial,
    );
    const warned: string[] = [];
    await bakeModel(
      { meshes, materials, warnings: [], notes: [] },
      { name: 'mouth', lodCells: null },
      { warn: (line) => warned.push(line) },
    );
    return warned.filter((line) => line.includes('wound'));
  };

  it('SAYS SO, by the name of what it is made of, how large it is and where', async () => {
    const [line, ...more] = await said(false);
    expect(more).toEqual([]);
    expect(line).toMatch(/4 triangles/);
    expect(line).toMatch(/lining/);
    expect(line).toMatch(/0\.00, 1\.00/);
  });

  it('and nothing of what is drawn from both sides, which no eye can tell', async () => {
    expect(await said(true)).toEqual([]);
  });
});
