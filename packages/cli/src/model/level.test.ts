import { expect, it } from 'vitest';
import { LevelSolids, placesOf, solidsIn } from '@driftengine/assets';
import { readDrft, writeDrft } from '@driftengine/drft';
import { NavMeshQuery } from '@driftengine/nav';
import { EMPTY, allDone, done } from './steps.ts';

it('A LEVEL IS ONE FILE: what is drawn, what is solid, where one can walk, what a surface is called, and places by name', async () => {
  const notes: string[] = [];
  const level = await allDone(
    EMPTY,
    [
      { do: 'box', name: 'ground', size: [20, 0.2, 10], at: [0, -0.2, 0], colour: '#777777' },
      { do: 'box', name: 'kerb', size: [2, 0.25, 10], at: [0, 0, 0], colour: '#999999' },
      { do: 'box', name: 'hedge', size: [0.5, 1, 7], at: [5, 0, -1.5], colour: '#335522' },
      { do: 'spot', name: 'gate', at: [8, 0, 0], turn: [0, 90, 0] },
      { do: 'spot', name: 'start', at: [-8, 0, 0] },
      { do: 'solids' },
      { do: 'walkable' },
    ],
    { note: (line: string) => notes.push(line) } as never,
  );
  const read = readDrft(writeDrft(level));
  const [gate, start] = placesOf(read);
  expect(gate).toMatchObject({ name: 'gate', at: [8, 0, 0], props: { spot: 'gate' } });
  expect(gate?.yaw).toBeCloseTo(Math.PI / 2, 5);
  expect(start).toMatchObject({ name: 'start', yaw: 0 });
  const solids = solidsIn(read.data);
  expect(solids).toBeInstanceOf(LevelSolids);
  expect(solids?.parts.map(({ name }) => name)).toEqual(['ground', 'kerb', 'hedge']);
  /* Over the kerb and round the hedge, which is longer than straight through it. */
  const out = new Float64Array(200);
  const count = new NavMeshQuery(read.navigation!).findPath(-8, 0, 8, 0, 1, out);
  let long = 0;
  for (let i = 1; i < count; i += 1)
    long += Math.hypot(out[i * 2]! - out[i * 2 - 2]!, out[i * 2 + 1]! - out[i * 2 - 1]!);
  expect(count).toBeGreaterThan(2);
  expect(long).toBeGreaterThan(16.3);
  expect(long).toBeLessThan(18);
  expect(notes.join()).toMatch(/m² to walk on/);

  await expect(done(level, { do: 'walkable', height: 1.8, radius: 6 })).rejects.toThrow(
    /no ground in it/,
  );
});

it('A PLACE MADE IN ANOTHER PROGRAM IS AN EMPTY WITH THE WORD IN ITS NAME, wherever it hangs', () => {
  const half = Math.SQRT1_2;
  const node = {
    translation: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    scale: [1, 1, 1],
    mesh: -1,
    parent: -1,
  } as const;
  const nodes = [
    { ...node, name: 'yard', translation: [10, 0, 0], rotation: [0, half, 0, half] },
    { ...node, name: 'Place.well', translation: [0, 1, 2], parent: 0 },
    { ...node, name: 'lamp' },
    { ...node, name: 'place mat', mesh: 0 },
  ] as const;
  const [well, ...others] = placesOf({ nodes });
  expect(others).toEqual([]);
  expect(well?.name).toBe('well');
  /* Two metres ahead of a yard that is turned a quarter to the right. */
  expect(well?.at.map((x) => Math.abs(+x.toFixed(4)))).toEqual([12, 1, 0]);
  expect(well?.yaw).toBeCloseTo(Math.PI / 2, 5);
});
