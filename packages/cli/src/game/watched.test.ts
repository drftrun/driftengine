import { expect, test } from 'vitest';
import { unevenPictures } from '@driftengine/animation';
import { LEAD, aloneWays, pictureAt, rowsOf, takeUp, tellFound } from './watched.ts';
import type { Found, Way } from './watched.ts';

const EVEN = { hz: 60, isUneven: false };
const way = (more: Partial<Way> = {}): Way => ({
  act: 'turn',
  before: [],
  rate: EVEN,
  moment: 0,
  moments: 4,
  ...more,
});
const fault = (much: number) => ({
  kind: 'leaps',
  joint: 'hand',
  much,
  seconds: 1,
  says: `"hand" leaps: ${much} mm`,
});

test('ACTS ARE DONE ONE AFTER ANOTHER IN BOTH ORDERS, and one act alone is no row', () => {
  const rows = rowsOf(['walk', 'turn', 'sit']);
  expect(rows.map((row) => row.map(({ act }) => act))).toEqual([
    ['walk', 'turn', 'sit'],
    ['sit', 'turn', 'walk'],
  ]);
  expect(rows[1]!.map(({ before }) => before)).toEqual([[], ['sit'], ['sit', 'turn']]);
  expect(rowsOf(['walk'])).toEqual([]);
});

test('AN ACT ALONE IS PLAYED AT EVERY RATE, and from several moments at one of them', () => {
  expect(aloneWays('walk', 4).map(({ rate, moment }) => [rate.hz, moment])).toEqual([
    [8, 0],
    [11, 0],
    [15, 0],
    [20, 0],
    [30, 0],
    [45, 0],
    [57, 0],
    [60, 0],
    [60, 1],
    [60, 2],
    [60, 3],
    [144, 0],
  ]);
  expect(aloneWays('walk', 2, { hz: 90, isUneven: true })).toHaveLength(2);
});

test('A FAULT IS TOLD ONCE, where it is worst, and by the shortest way to it', () => {
  const found: Found[] = [];
  takeUp(found, way(), 'one', [fault(50)]);
  takeUp(found, way({ moment: 2 }), 'one', [fault(80)]);
  takeUp(found, way({ before: ['walk'] }), 'one', [fault(90)]);
  expect(found).toHaveLength(1);
  expect(found[0]).toMatchObject({ much: 80, times: 3, way: { moment: 2, before: [] } });
  takeUp(found, way({ before: ['walk', 'sit'] }), 'two', [fault(60)]);
  expect(found.map(tellFound)).toEqual([
    'turn, one: "hand" leaps: 80 mm. At 60 pictures a second, and in 2 more runs',
    'turn after walk, sit, two: "hand" leaps: 60 mm. At 60 pictures a second',
  ]);
});

test('A SECOND COMES BACK TO THE PICTURE IT WAS SEEN IN, with even pictures and with uneven ones', () => {
  for (const hz of [30, 60, 144])
    for (const picture of [1, 2, 7, 40])
      expect(pictureAt({ hz, isUneven: false }, (LEAD - 1 + picture) / hz)).toBe(picture);
  const next = unevenPictures(45);
  let seconds = (LEAD - 1) / 45;
  for (let picture = 1; picture <= 40; picture++) {
    seconds += next();
    expect(pictureAt({ hz: 45, isUneven: true }, seconds)).toBe(picture);
  }
});
