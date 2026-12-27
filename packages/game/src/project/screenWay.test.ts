import { expect, it } from 'vitest';
import { screenWayOf } from './screenWay.ts';

it('A PHONE IS HELD ON ITS SIDE UNLESS THE GAME SAYS OTHERWISE', () => {
  expect(screenWayOf({})).toBe('landscape');
  expect(screenWayOf({ screen: 'portrait' })).toBe('portrait');
  expect(screenWayOf({ screen: 'any' })).toBe('any');
});

it('takes no other word from a file somebody wrote by hand', () => {
  for (const screen of ['sideways', '', 7, null, true])
    expect(screenWayOf({ screen }), String(screen)).toBe('landscape');
});
