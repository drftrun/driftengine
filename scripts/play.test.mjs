/**
 * What a script that plays a game tells the browser, without one. That a game is played by it is `npm run cleanroom -- --look`, on a real GPU.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { keyOf, touchesBetween } from '../packages/core/scripts/play.mjs';

test('a key is told by its code, with what a page would be told of it', () => {
  assert.deepEqual(keyOf('KeyW'), { code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
  assert.deepEqual(keyOf('Digit3'), { code: 'Digit3', key: '3', windowsVirtualKeyCode: 51 });
  assert.deepEqual(keyOf('Space'), { code: 'Space', key: ' ', windowsVirtualKeyCode: 32 });
  assert.throws(
    () => keyOf('w'),
    /KeyW/,
    'and by its letter it is refused with the name it should have had',
  );
});

test('FINGERS LAND, MOVE AND LIFT ONE THING AT A TIME, and the one that lifts is the one named', () => {
  const at = (...all) => new Map(all.map(([id, x, y]) => [id, { x, y }]));
  const told = (before, after) =>
    touchesBetween(before, after).map(
      ({ type, touchPoints }) =>
        `${type} ${touchPoints.map(({ id, x, y }) => `${id}@${x},${y}`).join(' ')}`,
    );
  assert.deepEqual(told(at(), at([0, 10, 10])), ['touchStart 0@10,10']);
  assert.deepEqual(told(at([0, 10, 10]), at([0, 10, 10])), [], 'nothing where nothing changed');
  assert.deepEqual(told(at([0, 10, 10]), at([0, 10, 4], [1, 90, 50])), [
    'touchMove 0@10,4',
    'touchStart 0@10,4 1@90,50',
  ]);
  assert.deepEqual(told(at([0, 10, 4], [1, 90, 50]), at([0, 10, 4])), ['touchEnd 1@90,50']);
  assert.deepEqual(told(at([0, 10, 4]), at()), ['touchEnd ']);
});
