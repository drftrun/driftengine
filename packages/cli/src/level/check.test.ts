import { expect, test } from 'vitest';
import { levelSolids } from '@driftengine/assets';
import { readDrft, writeDrft } from '@driftengine/drft';
import type { Told } from '../model/step.ts';
import { EMPTY, allDone } from '../model/steps.ts';
import { type LevelTriangles, Sight, checkLevel } from './check.ts';
import { reachedFrom } from './reach.ts';

/** A yard twelve metres across with a wall all round it, and whatever else is said. */
const yard = async (...more: Told[]): Promise<LevelTriangles> => {
  const wall = (name: string, at: number[], size: number[]): Told => ({
    do: 'box',
    name,
    at,
    size,
  });
  const model = await allDone(EMPTY, [
    { do: 'box', name: 'ground', size: [12.4, 0.2, 12.4], at: [0, -0.2, 0] },
    wall('north', [0, 0, -6.1], [12.4, 3, 0.2]),
    wall('south', [0, 0, 6.1], [12.4, 3, 0.2]),
    wall('west', [-6.1, 0, 0], [0.2, 3, 12]),
    wall('east', [6.1, 0, 0], [0.2, 3, 12]),
    { do: 'box', name: 'crate', size: [0.8, 0.8, 0.8], at: [2, 0, 2] },
    ...more,
  ]);
  const { positions, indices, parts, partOf } = levelSolids(readDrft(writeDrft(model)));
  return { positions, indices, parts, partOf };
};
const kinds = (level: LevelTriangles, options = {}): string[] =>
  checkLevel(level, options).found.map(({ kind, part }) =>
    part === undefined ? kind : `${kind}: ${part}`,
  );

test('NOTHING IS SAID OF A YARD THAT IS WHOLE, from everywhere in it', async () => {
  const { found, places, rays } = checkLevel(await yard());
  expect(found).toEqual([]);
  expect(places).toBeGreaterThan(20);
  expect(rays).toBeGreaterThan(20_000);
});

test('A HOLE IS TOLD WITH WHERE TO STAND AND WHERE TO LOOK, once and not once from everywhere', async () => {
  const level = await yard(
    { do: 'cylinder', name: 'drill', radius: 0.4, height: 2, at: [-3, -1, -3] },
    { do: 'cut', what: 'ground', with: 'drill' },
  );
  const { found } = checkLevel(level, {
    stand: [
      [0, 0, 0],
      [1, 0, 1],
      [-1, 0, -5],
    ],
  });
  const holes = found.filter(({ kind }) => kind === 'hole');
  expect(holes).toHaveLength(1);
  expect(Math.hypot(holes[0]!.at[0] + 3, holes[0]!.at[2] + 3)).toBeLessThan(0.6);
  expect(holes[0]!.from![1]).toBeCloseTo(1.6);
  /* In a room without a roof the sky is a hole as well, and in a yard it is the sky. */
  expect(kinds(await yard(), { closed: true, stand: [[0, 0, 0]] })).toEqual(['hole']);
});

test('THE BACK OF A WALL IS A HOLE FROM THAT SIDE, unless it has two', async () => {
  const sheet: Told = { do: 'sheet', name: 'curtain', size: [2, 2], at: [0, 0, 0] };
  const stand = [[0, 0, -3]] as const;
  const once = kinds(await yard(sheet), { stand });
  expect(once).toContain('back: curtain');
  expect(kinds(await yard(sheet), { stand: [[0, 0, 3]] })).not.toContain('back: curtain');
  const level = await yard(sheet);
  expect(
    kinds(
      {
        ...level,
        parts: level.parts.map((part) => ({ ...part, bothSides: part.name === 'curtain' })),
      },
      { stand },
    ),
  ).not.toContain('back: curtain');
  expect(kinds(await yard(sheet), { stand, leave: ['curt*'] })).not.toContain('back: curtain');
});

test('WHAT FLOATS, and by how much; what leans on something does not', async () => {
  const level = await yard(
    { do: 'box', name: 'lamp', size: [0.3, 0.3, 0.3], at: [-2, 0.4, 2] },
    { do: 'box', name: 'shelf', size: [1, 0.05, 0.3], at: [0, 1.5, -5.85] },
    { do: 'ball', name: 'bird', radius: 0.1, at: [0, 8, 0] },
  );
  const { found } = checkLevel(level, { stand: [[0, 0, 0]] });
  expect(found.map(({ kind, part, isWrong }) => [kind, part, isWrong])).toEqual([
    ['floats', 'lamp', true],
    ['floats', 'bird', false],
  ]);
  expect(found[0]!.says).toMatch(/hangs 40 cm over/);
});

test('WHAT IS STOOD ON AND WHAT IS SEEN ARE HELD AGAINST EACH OTHER', async () => {
  const drawn = await yard({ do: 'box', name: 'rug', size: [3, 0.15, 3], at: [-2, 0, -2] });
  expect(
    kinds(drawn, {
      solids: drawn,
      stand: [
        [-2, 0.15, -2],
        [3, 0, -3],
      ],
    }),
  ).toEqual([]);
  const { found } = checkLevel(drawn, {
    solids: await yard(),
    stand: [
      [-2, 0.15, -2],
      [3, 0, -3],
    ],
  });
  expect(found[0]).toMatchObject({ kind: 'not solid', part: 'rug' });
  expect(found[0]!.says).toMatch(/15 cm under what is drawn: feet sink in/);
  expect(kinds(await yard(), { solids: drawn, stand: [[-2, 0, -2]] })[0]).toBe(
    'solid and not there: rug',
  );
});

test('A PLACE UNDER THE GROUND IS A MISTAKE OF ITS OWN, and not a thousand backs of faces', async () => {
  const under = checkLevel(await yard(), {
    stand: [
      [0, -1.5, 0],
      [40, 0, 0],
    ],
  });
  expect(under.found.map(({ kind }) => kind)).toEqual(['under the ground', 'under the ground']);
  expect(under.places).toBe(0);
});

test('WHERE A FLOOR ENDS OVER NOTHING IT IS SAID, and where another one goes on it is not', async () => {
  const deck = (name: string, x: number): Told => ({
    do: 'sheet',
    name,
    size: [3, 3],
    lies: true,
    at: [x, 0, 20],
  });
  const level = await yard(deck('one', 0), deck('two', 3));
  const ends = checkLevel(level, { stand: [[0, 0, 20]] }).found.filter(
    ({ kind }) => kind === 'edge',
  );
  expect(ends.length).toBeGreaterThan(2);
  expect(ends.every(({ at }) => Math.abs(at[0] - 1.5) > 0.2)).toBe(true);
  expect(ends.every(({ isWrong }) => !isWrong)).toBe(true);
});

test('A HALL LAID IN STONE HAS NO END OF THE WORLD IN ITS GROOVES: every stone ends in one, and the back of the groove goes on behind it', async () => {
  const hall = await allDone(EMPTY, [
    {
      do: 'rooms',
      rooms: [0, 0, 0, 6, 3, 5, 6.4, 0, 1, 9, 2.6, 4],
      openings: [5.9, 0, 1.6, 6.5, 2.2, 2.8],
      outside: 'none',
      worn: 0.5,
    },
    { do: 'loose', of: 'sand' },
  ]);
  const { positions, indices, parts, partOf } = levelSolids(readDrft(writeDrft(hall)));
  expect(checkLevel({ positions, indices, parts, partOf }).found).toEqual([]);
});

test('THE CAMERA BEHIND SOMEBODY SEES WHAT THEY DO NOT: a wall that is no wall from there, unless it is solid and stops it', async () => {
  const front: Told = { do: 'sheet', name: 'front', size: [4, 3], at: [0, 0, 0] };
  const level = await yard(front);
  const stand = [[0, 0, 1]] as const;
  const from = (options: object) =>
    checkLevel(level, { stand, ...options }).found.filter(({ part }) => part === 'front');
  expect(from({ solids: await yard() })).toEqual([]);
  const [seen, ...more] = from({ solids: await yard(), camera: 3.5 });
  expect(more).toEqual([]);
  expect(seen).toMatchObject({ kind: 'back', isWrong: true });
  /* It is told where the camera was, three metres and a half behind their head and on the other side of it. */
  expect(seen!.from![2]).toBeLessThan(-1);
  expect(seen!.says).toMatch(/by the camera behind them/);
  /* The front is solid as well: the camera stays on their side. */
  expect(from({ solids: level, camera: 3.5 })).toEqual([]);
});

test('ONLY WHERE THEY GET TO: they walk and drop, climb as high as is said, and go through no wall', async () => {
  const box = (name: string, at: number[], size: number[]): Told => ({ do: 'box', name, at, size });
  const level = await yard(
    /* A step, a stage behind it as high again, and a tower nobody climbs. */
    box('step', [-4, 0, 4], [2, 0.45, 2]),
    box('stage', [-2, 0, 4], [2, 0.9, 2]),
    box('tower', [4, 0, 4], [2, 2.5, 2]),
    /* And a yard outside of the wall. */
    box('beyond', [12, -0.2, 0], [11.6, 0.2, 12]),
  );
  const heights = (starts: readonly (readonly [number, number, number])[], climbs: number) => {
    const { places, isCut } = reachedFrom(new Sight(level), starts, climbs);
    expect(isCut).toBe(false);
    expect(places.some(([x]) => x > 6.3)).toBe(false);
    return [...new Set(places.map(([, y]) => Math.round(y * 100) / 100))].sort((a, b) => a - b);
  };
  expect(heights([[0, 0, 0]], 0.5)).toEqual([0, 0.45, 0.9]);
  /* The crate is 0.8 high and stands by itself. */
  expect(heights([[0, 0, 0]], 1)).toEqual([0, 0.45, 0.8, 0.9]);
  expect(heights([[0, 0, 0]], 0.2)).toEqual([0]);
  /* Down from the tower they get to everything, and up again they do not. */
  expect(heights([[4, 2.5, 4]], 0.2)).toEqual([0, 2.5]);
  expect(reachedFrom(new Sight(level), [[40, 0, 0]], 0.5).places).toEqual([]);
});
