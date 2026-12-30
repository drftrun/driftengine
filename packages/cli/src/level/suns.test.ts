import { expect, test } from 'vitest';
import type { DrftLight } from '@driftengine/drft';
import { inTheSky, strangeSuns, sunsIn } from './suns.ts';

const sun = (direction: [number, number, number], name = ''): DrftLight =>
  ({ kind: 'directional', name, direction }) as unknown as DrftLight;

test('A ROOM WITH ANOTHER SUN THAN THE PLACE ABOVE IT IS SAID, with where each stands', () => {
  const square = sunsIn('square.drft', [sun([0, -0.7071, 0.7071]), { kind: 'point' } as DrftLight]);
  const cellar = sunsIn('cellar.drft', [sun([-0.7071, -0.7071, 0], 'window')]);
  const [one, ...more] = strangeSuns([...square, ...cellar]);
  expect(more).toEqual([]);
  expect([one?.isWrong, one?.part, Math.round(one?.size ?? 0)]).toEqual([
    true,
    'cellar.drft (window)',
    60,
  ]);
  expect(one?.says).toContain('45° up, east (90°)');
  expect(one?.says).toContain('45° up, north (0°)');
});

test('the same sun, a little off for being rounded, is one sun, and a level with none says nothing', () => {
  expect(strangeSuns(sunsIn('a', [sun([0.5, -0.7, 0.2]), sun([1.02, -1.4, 0.4])]))).toEqual([]);
  expect(strangeSuns([])).toEqual([]);
});

test('what the game shades by goes first, and every file is held to it', () => {
  const said = { by: '--sun', toward: [0, 1, 0] as const };
  expect(
    strangeSuns([said, ...sunsIn('a', [sun([0, -1, 0])]), ...sunsIn('b', [sun([1, -1, 0])])]).map(
      ({ part }) => part,
    ),
  ).toEqual(['b']);
  expect(inTheSky([0, 1, 1])).toBe('45° up, south (180°)');
});
