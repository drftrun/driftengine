import { expect, it } from 'vitest';

import { personLook } from '../look.ts';
import { zonesMesh } from '../zones.ts';
import { personBytes } from './bytes.ts';
import { lipColour } from './figure.ts';
import { madeReal } from './made.ts';

it('SAYS HOW CURVED ITS SKIN IS, a forehead nearly flat and the tip of a nose round, or light tells it a triangle at a time', async () => {
  const { mesh } = madeReal(personLook({ body: 'real', hair: 'none' }), 2, await personBytes());
  const { positions, channel } = mesh;
  if (channel === undefined) throw new Error('nothing was said');
  const points = Array.from({ length: positions.length / 3 }, (_, v) => ({
    at: [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]] as [number, number, number],
    says: -(channel[v * 4 + 3] as number),
  }));
  const top = Math.max(...points.map(({ at }) => at[1]));
  const middle = points.filter(({ at }) => Math.abs(at[0]) < 0.01 && at[1] > top - 0.2);
  const furthest = (some: typeof points): (typeof points)[number] =>
    some.reduce((a, b) => (b.at[2] > a.at[2] ? b : a));
  /** What the eight nearest a place say, on the whole. */
  const round = ([x, y, z]: readonly [number, number, number]): number => {
    const far = ({ at }: (typeof points)[number]): number =>
      Math.hypot(at[0] - x, at[1] - y, at[2] - z);
    const near = [...points].sort((a, b) => far(a) - far(b)).slice(0, 8);
    return near.reduce((sum, { says }) => sum + says, 0) / near.length;
  };
  const nose = round(furthest(middle).at);
  const forehead = round(furthest(middle.filter(({ at }) => at[1] > top - 0.08)).at);
  /* A head is some eight centimetres round, and the tip of a nose about one and a half. */
  expect(forehead).toBeGreaterThan(0.02);
  expect(forehead).toBeLessThan(0.3);
  expect(nose).toBeGreaterThan(0.4);
});

it('AND SAYS SO IN THE PIECE THAT IS DRAWN, which is cut out of the whole of them: what they wear is told nothing of it', async () => {
  const { mesh, zones } = madeReal(
    personLook({ body: 'real', hair: 'none' }),
    2,
    await personBytes(),
  );
  const skin = zonesMesh(mesh, zones, (zone) => zone === 'skin');
  const rest = zonesMesh(mesh, zones, (zone) => zone !== 'skin');
  const said = Array.from(
    { length: (skin?.positions.length ?? 0) / 3 },
    (_, v) => skin?.channel?.[v * 4 + 3] ?? 0,
  );
  expect(said.length).toBeGreaterThan(1000);
  /* All but what is as flat as a table, and nobody has much of that. */
  expect(said.filter((one) => one < 0).length / said.length).toBeGreaterThan(0.98);
  expect(rest?.channel).toBeUndefined();
});

it("A LIP'S COLOUR ENDS WHERE THE LIP DOES: none of it on what is half a lip between two points, nor past the corner of the mouth", () => {
  expect(lipColour(1, 0)).toBe(1);
  expect(lipColour(1, -3)).toBe(1);
  expect(lipColour(0.45, 0)).toBe(0);
  expect(lipColour(1, 0.6)).toBe(0);
  expect(lipColour(0.7, 0)).toBeGreaterThan(0.3);
  expect(lipColour(0.7, 0)).toBeLessThan(0.7);
});
