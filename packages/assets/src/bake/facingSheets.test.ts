/** Faces a few millimetres apart that look at each other, and all that is as near together and right. */
import { describe, expect, it } from 'vitest';
import type { DrftMaterial, MeshData } from '@driftengine/drft';
import { facingSheets } from './facingSheets.ts';
import { bakeModel } from './model.ts';

type Piece = Pick<MeshData, 'positions' | 'indices'>;
type At = readonly [x: number, y: number, z: number];

/** A sheet of `n` by `n` squares, `wide` by `long`, that lies at `at` and looks up, or down. */
function sheet(at: At, wide: number, long: number, looks: 'up' | 'down', n = 4): Piece {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= n; i += 1)
    for (let j = 0; j <= n; j += 1)
      positions.push(at[0] + (wide * i) / n, at[1], at[2] + (long * j) / n);
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) {
      const [a, b, c, d] = [i, i + 1, i, i + 1].map(
        (x, k) => x * (n + 1) + j + (k > 1 ? 1 : 0),
      ) as [number, number, number, number];
      indices.push(...(looks === 'up' ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}

/** A closed box with its outside out, or its inside. */
function box(low: At, high: At, isInsideOut = false): Piece {
  const positions: number[] = [];
  for (let c = 0; c < 8; c += 1)
    for (let a = 0; a < 3; a += 1) positions.push(((c >> a) & 1 ? high : low)[a] as number);
  const out = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3,
    5, 3, 7, 5,
  ];
  if (isInsideOut)
    for (let t = 0; t < out.length; t += 3)
      [out[t + 1], out[t + 2]] = [out[t + 2] as number, out[t + 1] as number];
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(out) };
}

function all(...pieces: Piece[]): Piece {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const piece of pieces) {
    const from = positions.length / 3;
    positions.push(...piece.positions);
    indices.push(...Array.from(piece.indices, (i) => i + from));
  }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}

const PAGE = [0.2, 0.3] as const;
/** A page of two sheets 2 mm apart: insides out, or as it should be. */
const page = (y: number, isRight = false): Piece =>
  all(
    sheet([1, y, 0], ...PAGE, isRight ? 'down' : 'up'),
    sheet([1, y + 0.002, 0], ...PAGE, isRight ? 'up' : 'down'),
  );

/** The same 3 mm thick. */
const page3 = (y: number, isRight = false): Piece =>
  all(
    sheet([1, y, 0], ...PAGE, isRight ? 'down' : 'up'),
    sheet([1, y + 0.003, 0], ...PAGE, isRight ? 'up' : 'down'),
  );

describe('two sheets that look at each other', () => {
  it('ARE FOUND, WITH HOW MUCH OF THEM THERE IS, HOW FAR APART THEY ARE AND WHERE', () => {
    const found = facingSheets(page(0.5));
    /* 20 by 30 cm, twice. */
    expect(found?.area).toBeCloseTo(0.12, 4);
    expect(found?.gap).toBeCloseTo(0.002, 5);
    const [x, y, z] = found?.at ?? [NaN, NaN, NaN];
    expect(x).toBeGreaterThan(1.05);
    expect(x).toBeLessThan(1.15);
    expect(z).toBeGreaterThan(0.1);
    expect(z).toBeLessThan(0.2);
    expect(y).toBeCloseTo(0.501, 2);
  });

  it('are found where they are joined at their edges, which is a thin box inside out', () => {
    const found = facingSheets(box([0, 0, 0], [0.2, 0.003, 0.3], true));
    expect(found?.area).toBeCloseTo(0.12, 3);
    expect(found?.gap).toBeCloseTo(0.003, 5);
  });

  it('are found by a sheet of two triangles as by one of many, and only as far as they lie over each other', () => {
    const half = all(sheet([0, 0, 0], 1, 1, 'up', 1), sheet([0.5, 0.004, 0], 1, 1, 'down', 60));
    expect(facingSheets(half)?.area).toBeCloseTo(1, 1);
  });

  it('IS SAID OF NOTHING THAT IS RIGHT: two sides that look away, a closed thin box, a face drawn once for each side of it', () => {
    expect(facingSheets(page(0.5, true))).toBeNull();
    expect(facingSheets(box([0, 0, 0], [0.2, 0.003, 0.3]))).toBeNull();
    expect(
      facingSheets(all(sheet([0, 0, 0], 1, 1, 'up'), sheet([0, 0, 0], 1, 1, 'down'))),
    ).toBeNull();
    expect(
      facingSheets({ positions: new Float32Array(0), indices: new Uint32Array(0) }),
    ).toBeNull();
  });

  it('nor of what is right and stands close: the pages of a book, and the planks of a floor', () => {
    /* Pages 2 mm thick and 3 mm from one another: what each looks at is another page, and its own back is nearer. */
    expect(facingSheets(all(page(0, true), page(0.005, true), page(0.01, true)))).toBeNull();
    const planks = [0, 1, 2, 3].map((i) => box([i * 0.103, 0, 0], [i * 0.103 + 0.1, 0.1, 2]));
    expect(facingSheets(all(...planks))).toBeNull();
  });

  it('nor of the walls of a groove, which are as near together and no wider than that', () => {
    /* A sheet with a slot 3 mm wide and 6 mm deep all along it, 2 m. */
    const wall = (x: number, looks: 1 | -1): Piece => ({
      positions: Float32Array.from([x, 0, 0, x, 0, 2, x, -0.006, 0, x, -0.006, 2]),
      indices: Uint32Array.from(looks > 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]),
    });
    const slot = all(
      sheet([-1, 0, 0], 1, 2, 'up'),
      wall(0, 1),
      sheet([0, -0.006, 0], 0.003, 2, 'up'),
      wall(0.003, -1),
      sheet([0.003, 0, 0], 1, 2, 'up'),
    );
    expect(facingSheets(slot)).toBeNull();
  });

  it('NOR OF A LINING, OR OF A PLATE ON WHAT IT LIES ON: BETWEEN THE TWO IT IS OUTSIDE OF BOTH, AND BETWEEN TWO INSIDES IT IS NOT', () => {
    /* A plate 4 mm thick without its rim, so that it is closed nowhere, half a millimetre over a slab that is open below. */
    const slab = all(sheet([0, 0, 0], 1, 1, 'up'), sheet([0, -0.1, 0], 1, 1, 'down'));
    const plate = all(sheet([0, 5e-4, 0], 1, 1, 'down'), sheet([0, 0.0045, 0], 1, 1, 'up'));
    expect(facingSheets(all(slab, plate))).toBeNull();
    /* The lining of a coat: the cloth of it 6 mm thick, and that of the lining 2 mm, 1 mm apart. */
    const cloth = (y: number, thick: number): Piece =>
      all(sheet([0, y, 0], 0.5, 0.8, 'down'), sheet([0, y + thick, 0], 0.5, 0.8, 'up'));
    expect(facingSheets(all(cloth(0, 0.002), cloth(0.003, 0.006)))).toBeNull();
    /* The plate the wrong way round lies there as well, and is one. */
    const wrong = all(sheet([0, 5e-4, 0], 1, 1, 'up'), sheet([0, 0.0045, 0], 1, 1, 'down'));
    expect(facingSheets(all(slab, wrong))?.gap).toBeCloseTo(0.004, 5);
  });

  it('nor of a thing with two sides whose every triangle is there once for each side of it', () => {
    const plate = page(0.5, true);
    const other = page(0.5);
    expect(facingSheets(all(plate, other))).toBeNull();
  });

  it('NOR OF ONE SHEET FOLDED OVER ITSELF, OR OF TWO LEAVES THAT CROSS: TWO SIDES OF ONE THING END WHERE THE OTHER DOES', () => {
    /** One cloth of `rows` across, each a height along it, 60 cm wide. */
    const cloth = (rows: readonly (readonly [x: number, y: number])[]): Piece => {
      const positions = rows.flatMap(([x, y]) => [x, y, 0, x, y, 0.6]);
      const indices = rows.slice(1).flatMap((_, i) => {
        const a = i * 2;
        return [a, a + 1, a + 2, a + 1, a + 3, a + 2];
      });
      return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
    };
    /* It goes along, comes back 3 mm above itself for 10 cm of its 60, and then up and away: a pleat. */
    const up = Array.from({ length: 13 }, (_, i): [number, number] => [i * 0.05, 0]);
    const back: [number, number][] = [
      [0.6, 0.003],
      [0.55, 0.003],
      [0.5, 0.003],
      [0.45, 0.05],
      [0.4, 0.1],
      [0.35, 0.15],
    ];
    expect(facingSheets(cloth([...up, ...back]))).toBeNull();
    /* The same cloth brought back over all of itself is two sides, and joined at one edge. */
    const over = up.map(([x]): [number, number] => [x, 0.003]).reverse();
    expect(facingSheets(cloth([...up, ...over]))?.area).toBeCloseTo(0.72, 1);

    /* A leaf over a tenth of another, corner over corner. */
    const leaves = all(
      sheet([0, 0, 0], 0.4, 0.4, 'up', 16),
      sheet([0.27, 0.002, 0.27], 0.4, 0.4, 'down', 16),
    );
    expect(facingSheets(leaves)).toBeNull();
  });

  it('nor of one sheet that lies face down on a floor, which is a label the wrong way round and not a thing with two sides', () => {
    const floor = sheet([0, 0, 0], 3, 3, 'up', 30);
    expect(facingSheets(all(floor, sheet([1, 0.001, 1], 0.3, 0.3, 'down')))).toBeNull();
  });

  it('and is said of the pages of a book with their insides out, however near together they lie', () => {
    /* 3 mm thick and 1 mm from one another: what is nearest to a sheet is the page next to it, behind its back. */
    const found = facingSheets(all(page3(0), page3(0.004), page3(0.008), page3(0.012)));
    expect(found?.area).toBeCloseTo(0.48, 2);
    expect(found?.gap).toBeCloseTo(0.003, 5);
    const right = [0, 0.004, 0.008, 0.012].map((y) => page3(y, true));
    expect(facingSheets(all(...right))).toBeNull();
  });

  it('nor of two narrow strips that stand together like the walls of a slot, though they are all there is of them', () => {
    const strip = (x: number, looks: 1 | -1, deep: number): Piece => ({
      positions: Float32Array.from([x, 0, 0, x, 0, 2, x, -deep, 0, x, -deep, 2]),
      indices: Uint32Array.from(looks > 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]),
    });
    expect(facingSheets(all(strip(0, 1, 0.006), strip(0.003, -1, 0.006)))).toBeNull();
    expect(facingSheets(all(strip(0, 1, 0.06), strip(0.003, -1, 0.06)))).not.toBeNull();
  });

  it('nor of sheets further apart than two sides of one thing are, for how large it is and in what unit it is told', () => {
    const apart = (y: number, size = 1): Piece =>
      all(sheet([0, 0, 0], size, size, 'up'), sheet([0, y, 0], size, size, 'down'));
    expect(facingSheets(apart(0.004))).not.toBeNull();
    expect(facingSheets(apart(0.006))).toBeNull();
    /* The same in centimetres, which the file says. */
    expect(facingSheets(apart(0.4, 100), { unit: 0.01 })?.area).toBeCloseTo(2, 3);
    expect(facingSheets(apart(0.6, 100), { unit: 0.01 })).toBeNull();
    /* Two sides of something the size of a hand, 4 mm between them: a box with a room in it, and no sheet. */
    expect(facingSheets(apart(0.004, 0.1))).toBeNull();
    expect(facingSheets(apart(0.002, 0.1))).not.toBeNull();
  });

  it('and is said by the bake once a mesh, with its name, and not of one with less of it than matters', async () => {
    const told: string[] = [];
    const whole = (piece: Piece): MeshData => ({
      ...piece,
      positions: piece.positions as Float32Array,
      indices: piece.indices as Uint32Array,
      normals: new Float32Array(piece.positions.length).fill(0.577),
      colors: new Float32Array(piece.positions.length).fill(1),
      emissive: new Float32Array(piece.positions.length / 3),
    });
    const material = (name: string): DrftMaterial => ({ name, doubleSided: true }) as DrftMaterial;
    await bakeModel(
      {
        meshes: [
          whole(all(page(0.5), page(0.6))),
          whole(all(sheet([0, 0, 0], 0.02, 0.02, 'up'), sheet([0, 5e-4, 0], 0.02, 0.02, 'down'))),
        ],
        materials: [material('paper'), material('label')],
        warnings: [],
        notes: [],
      } as never,
      { name: 'book', lodCells: null },
      { warn: (line) => told.push(line) },
    );
    /* The two pages are one page twice, which is written once and looked at once. */
    const about = told.filter((line) => line.includes('look at each other'));
    expect(about).toHaveLength(1);
    expect(about[0]).toMatch(/If its outside is another mesh, it is right as it is/);
    expect(about[0]).toMatch(/mesh 0 "paper" has 1200 square centimetres .* 2\.0 mm away/);
  });
});
