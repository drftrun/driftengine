import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { finerMesh } from './finer.ts';
import { meltedMesh } from './melt.ts';
import { done } from './steps.ts';

const box = ([x, y, z]: readonly number[], [w, h, d]: readonly number[]): MeshData => {
  const at = Array.from({ length: 8 }, (_, i) => [
    x! + (i & 1 ? w! : -w!) / 2,
    y! + (i & 2 ? h! : -h!) / 2,
    z! + (i & 4 ? d! : -d!) / 2,
  ]);
  const faces = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3,
    5, 3, 7, 5,
  ];
  return {
    positions: new Float32Array(at.flat()),
    normals: new Float32Array(24),
    colors: new Float32Array(24).fill(1),
    emissive: new Float32Array(8),
    indices: new Uint32Array(faces),
  } as MeshData;
};
/** How much is inside of a closed shape, and whether every edge has its two sides. */
const measured = ({ positions: p, indices }: MeshData) => {
  let volume = 0;
  const edges = new Map<string, number>();
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) =>
      p.subarray(indices[t + k]! * 3, indices[t + k]! * 3 + 3),
    ) as [Float32Array, Float32Array, Float32Array];
    volume +=
      (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
        a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) +
        a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) /
      6;
    for (let k = 0; k < 3; k++) {
      const [x, y] = [indices[t + k]!, indices[t + ((k + 1) % 3)]!];
      edges.set(`${x} ${y}`, (edges.get(`${x} ${y}`) ?? 0) + 1);
    }
  }
  const isClosed = [...edges].every(
    ([key, many]) => many === 1 && edges.get(key.split(' ').reverse().join(' ')) === 1,
  );
  return { volume, isClosed };
};

it('SHAPES THAT TOUCH OR GO INTO EACH OTHER COME OUT AS ONE CLOSED SKIN with nothing left inside', () => {
  /* Two boxes of 0.2 that share a half: 0.2 · 0.2 · 0.3 in all. */
  const one = meltedMesh([box([0, 0, 0], [0.2, 0.2, 0.2]), box([0.1, 0, 0], [0.2, 0.2, 0.2])], {
    grid: 0.01,
    soft: 0,
  });
  const { volume, isClosed } = measured(one);
  expect(isClosed).toBe(true);
  expect(volume).toBeGreaterThan(0.012 * 0.98);
  expect(volume).toBeLessThan(0.012 * 1.02);
  /* No corner of it is inside of either: a centimetre in from the sides there is nothing. */
  for (let i = 0; i < one.positions.length; i += 3) {
    const [x, y, z] = one.positions.subarray(i, i + 3);
    expect(x! > -0.088 && x! < 0.188 && Math.abs(y!) < 0.088 && Math.abs(z!) < 0.088).toBe(false);
  }
});

it('SOFTER ROUNDS THE CREASE BETWEEN THEM AND THEIR EDGES, and takes a fifth of two thin ones at the most', () => {
  const parts = [box([0, 0, 0], [0.4, 0.1, 0.2]), box([0, 0.1, 0], [0.1, 0.2, 0.2])];
  const [hard, soft] = [0, 0.02].map((by) => meltedMesh(parts, { grid: 0.01, soft: by })) as [
    MeshData,
    MeshData,
  ];
  /* Where the upright one meets the flat one, at 0.05 along and up, there is a fillet: something of the skin is out past that crease. */
  const fills = (mesh: MeshData): number => {
    let most = -1;
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const [x, y, z] = mesh.positions.subarray(i, i + 3);
      if (Math.abs(z!) < 0.05 && x! > 0.03 && x! < 0.1 && y! > 0.03 && y! < 0.1)
        most = Math.max(most, Math.min(x! - 0.05, y! - 0.05));
    }
    return most;
  };
  expect(fills(hard)).toBeLessThan(0.004);
  expect(fills(soft)).toBeGreaterThan(0.005);
  expect(measured(soft).isClosed).toBe(true);
  expect(measured(soft).volume / measured(hard).volume).toBeGreaterThan(0.8);
});

it('A SHAPE WITH A HOLE IN IT IS REFUSED, since nobody can say what is inside of it', () => {
  const open = box([0, 0, 0], [1, 1, 1]);
  expect(() =>
    meltedMesh([{ ...open, indices: open.indices.subarray(6) as Uint32Array }], {
      grid: 0.1,
      soft: 0,
    }),
  ).toThrow(/open|closed/);
  expect(() =>
    meltedMesh([finerMesh(open, { times: 1, sharp: 60 })], { grid: 0.0001, soft: 0 }),
  ).toThrow(/grid/);
});

it('AS A STEP THE FIRST SHAPE KEEPS ITS NAME AND ITS COLOUR and the others are gone', async () => {
  let model = await done(
    { meshes: [] },
    { do: 'ball', name: 'shoe toe', radius: 0.06, at: [0, 0.06, 0.1], colour: '#ff0000' },
  );
  model = await done(model, { do: 'box', name: 'shoe sole', size: [0.1, 0.03, 0.28] });
  model = await done(model, { do: 'box', name: 'mat', size: [1, 0.01, 1], at: [0, -0.1, 0] });
  const { meshes } = await done(model, { do: 'melt', what: 'shoe*' });
  expect(meshes).toHaveLength(2);
  const [shoe] = meshes as [MeshData];
  expect([...shoe.colors.subarray(0, 3)].map((x) => x > 0.5)).toEqual([true, false, false]);
  expect(measured(shoe).isClosed).toBe(true);
});
