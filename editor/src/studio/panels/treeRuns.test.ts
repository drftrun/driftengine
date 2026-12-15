import { expect, test } from 'vitest';
import { runsIn } from './treeRuns.ts';

const NAMES: Record<string, string> = {
  sea: 'Sea',
  'pine-1': 'Pines',
  'pine-2': 'Pines',
  'pine-3': 'Pines',
  rock: 'Rock',
  'stone-1': 'Stones',
  'stone-2': 'Stones',
  'pine-4': 'Pines',
};
const alike = (a: string, b: string): boolean => NAMES[a] === NAMES[b];

test('A RUN OF THREE OR MORE ALIKE IN A ROW IS ONE ENTRY, and two alike or alike apart stay rows', () => {
  expect(runsIn(Object.keys(NAMES), alike)).toEqual([
    'sea',
    ['pine-1', 'pine-2', 'pine-3'],
    'rock',
    'stone-1',
    'stone-2',
    'pine-4',
  ]);
});

test('a list that is one run ends with it', () => {
  expect(runsIn(['pine-1', 'pine-2', 'pine-3'], alike)).toEqual([['pine-1', 'pine-2', 'pine-3']]);
});
