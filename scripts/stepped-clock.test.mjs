import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { steppedClockScript } from '../packages/core/scripts/steppedClock.mjs';

/** A page that draws whenever it may, and what it is told the time is in each picture. */
async function played(...runs) {
  const times = [];
  const window = {};
  let real = 0;
  const context = vm.createContext({
    window,
    performance: { now: () => real },
    Date: { now: () => 1000 + real },
    Math: Object.create(Math),
    Promise,
    Error,
    Boolean,
    console,
    setTimeout,
  });
  window.requestAnimationFrame = (callback) => setTimeout(() => callback((real += 3)), 0);
  vm.runInContext(steppedClockScript(), context);
  while (window.__driftengineClock?.taken !== true) await new Promise((r) => setTimeout(r, 1));
  const lasted = [];
  window.__driftengineClock.after = (_frame, seconds) => lasted.push(seconds);
  const draw = (now) => {
    times.push(now);
    window.requestAnimationFrame(draw);
  };
  window.requestAnimationFrame(draw);
  await new Promise((r) => setTimeout(r, 10));
  for (const run of runs) await window.__driftengineClock.run(...run);
  return lasted;
}

test('PICTURES OF A STEPPED CLOCK ARE AS LONG AS THEY ARE ASKED TO BE, each like the next', async () => {
  const lasted = await played([10, 50]);
  assert.equal(lasted.length, 10);
  for (const one of lasted) assert.ok(Math.abs(one - 0.02) < 1e-12);
});

test('UNEVEN ONES ARE THOSE THE CHECK OF A MOVEMENT PLAYS, the same each time, over as many runs as they are asked for in', async () => {
  /* What `unevenPictures(45)` of @driftengine/animation answers first. */
  const own = [];
  for (let k = 0, state = 7; k < 40; k += 1) {
    state = (state * 16807) % 2147483647;
    const r = state / 2147483647;
    own.push((0.75 + 0.5 * r + (r > 0.93 ? 0.9 : 0)) / 45);
  }
  const lasted = await played([25, 45, true], [15, 45, true]);
  assert.equal(lasted.length, 40);
  lasted.forEach((one, k) =>
    assert.ok(Math.abs(one - own[k]) < 1e-9, `${k}: ${one} and ${own[k]}`),
  );
  assert.ok(Math.max(...lasted) / Math.min(...lasted) > 1.5);
  /* After an even run it begins as it did the first time. */
  const again = await played([25, 45, true], [3, 45], [15, 45, true]);
  again.slice(28).forEach((one, k) => assert.ok(Math.abs(one - own[k]) < 1e-9));
});
