import { expect, test } from 'vitest';

import {
  WATER_FRAG_FIELDS,
  WATER_FRAG_SIZE,
  WATER_VERT_FIELDS,
  WATER_VERT_SIZE,
} from './waterPass.ts';
import { WATER_WET_FIELDS, WATER_WET_SIZE, wetFromWater } from './waterWetPass.ts';

/*
 * The wall and the sea beside it are told of one sea, and a field landing beside its place is a wet wall lit by a lamp's
 * radius: a plausible picture, and nothing raised.
 */
test('EVERYTHING THE WET PASS READS OF THE SEA IS THE WATER\u2019S OWN, WORD FOR WORD, WHEREVER EITHER KEEPS IT', () => {
  const vertex = new Int32Array(WATER_VERT_SIZE / 4).map((_, i) => 10_000 + i);
  const fragment = new Int32Array(WATER_FRAG_SIZE / 4).map((_, i) => 20_000 + i);
  const wet = new Int32Array(WATER_WET_SIZE / 4).fill(-1);
  wetFromWater(vertex, fragment, wet);

  const told = (name: string): number => wet[(WATER_WET_FIELDS[name]?.offset ?? NaN) / 4] as number;
  expect(told('uWaveGain')).toBe(10_000 + (WATER_VERT_FIELDS['uWaveGain']?.offset ?? NaN) / 4);
  expect(told('uEdge')).toBe(20_000 + (WATER_FRAG_FIELDS['uEdge']?.offset ?? NaN) / 4);
  /* An array's last element as well as its first: sixteen lamps of a row of four words each. */
  const lamps = WATER_FRAG_FIELDS['uLightCone'];
  const here = WATER_WET_FIELDS['uLightCone'];
  expect(wet[(here?.offset ?? NaN) / 4 + 15 * 4 + 3]).toBe(
    20_000 + (lamps?.offset ?? NaN) / 4 + 15 * 4 + 3,
  );
  /* And its own one thing is left to it. */
  expect(told('uWetReach')).toBe(-1);
});
