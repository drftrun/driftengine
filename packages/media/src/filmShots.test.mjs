/**
 * A trailer's plan: where each shot is cut, where its camera is, and when it is filmed again. What comes out of a real page is looked at with a browser.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cameraAt, eachOf, planShots, shotKey, sizeOf } from '../scripts/filmShots.mjs';

test('EVERY CUT IS ON A BEAT, TO THE PICTURE, and what a picture is off by is not added up', () => {
  /* A beat at 128 a minute is 28.125 pictures: four are 112.5, and forty shots of them would be twenty pictures off if each were rounded. */
  const shots = Array.from({ length: 40 }, () => ({ beats: 4 }));
  const plan = planShots({ shots, music: { bpm: 128, begins: 0.35 }, fps: 60 });
  for (const [i, { from, pictures }] of plan.entries()) {
    const ends = 0.35 + ((i + 1) * 4 * 60) / 128;
    assert.ok(Math.abs((from + pictures) / 60 - ends) <= 1 / 120 + 1e-9, `shot ${i}`);
  }
  assert.equal(plan[0].from, 0);
  assert.equal(plan[7].from, plan[6].from + plan[6].pictures);
});

test('a shot is told in beats or in seconds, and what is wrong with a list is said by its name', () => {
  assert.equal(planShots({ shots: [{ seconds: 1.5 }], fps: 24 })[0].pictures, 36);
  assert.throws(() => planShots({ shots: [{ name: 'gate' }] }), /"gate" says neither or both/);
  assert.throws(() => planShots({ shots: [{ name: 'gate', beats: 4 }] }), /"music" has no "bpm"/);
  assert.throws(
    () =>
      planShots({
        shots: [
          { name: 'a', seconds: 1 },
          { name: 'a', seconds: 1 },
        ],
      }),
    /two are called "a"/,
  );
  assert.throws(() => planShots({ shots: [] }), /none in the list/);
  assert.deepEqual(sizeOf('1080x1920'), [1080, 1920]);
  assert.throws(() => sizeOf('large'), /is no size/);
});

test('a camera goes through each of its places, from rest and to rest', () => {
  const keys = [
    { eye: [0, 1, 0], at: [0, 0, -5], fov: 60 },
    { eye: [4, 1, 0], at: [0, 0, -5], fov: 40 },
    { eye: [8, 3, 0], at: [0, 0, -5], fov: 40 },
  ];
  assert.deepEqual(cameraAt(keys, 0).eye, [0, 1, 0]);
  assert.deepEqual(cameraAt(keys, 0.5).eye, [4, 1, 0]);
  const last = cameraAt(keys, 1);
  assert.ok(Math.abs(last.eye[0] - 8) < 1e-4 && Math.abs(last.eye[1] - 3) < 1e-4);
  assert.equal(cameraAt(keys, 0).fovYDeg, 60);
  /* A sixtieth of a shot after it began it has gone less than a hundredth of the way it goes in its middle. */
  const began = cameraAt(keys, 1 / 60).eye[0];
  const middle = cameraAt(keys, 0.5 + 1 / 60).eye[0] - 4;
  assert.ok(began < middle / 4, `${began} against ${middle}`);
  assert.equal(cameraAt([keys[1]], 0.7), keys[1]);
});

test('WHAT A SHOT DOES IN THE GAME IS DONE THERE, once its place and its act, and its camera before every picture', () => {
  const told = [];
  globalThis.__driftengineGame = {
    places: ['gate'],
    put: (place) => told.push(`at ${place}`),
    acts: { run: { begin: () => told.push('runs') } },
    camera: ({ eye }) => told.push(eye[0]),
  };
  const shot = {
    name: 'one',
    place: 'gate',
    act: 'run',
    camera: [{ eye: [3, 0, 0], at: [0, 0, 0] }],
    seconds: 2,
  };
  const each = new Function(`return ${eachOf(shot)}`)();
  each(0);
  each(1);
  assert.deepEqual(told, ['at gate', 'runs', 3, 3]);
  const wrong = new Function(`return ${eachOf({ name: 'two', place: 'tower', seconds: 1 })}`)();
  assert.throws(() => wrong(0), /There is no place "tower": gate/);
  assert.equal(eachOf({ name: 'three', seconds: 1 }), null);
  delete globalThis.__driftengineGame;
  delete globalThis.__shot;
});

test('a shot is filmed again when it or the page has changed, and not otherwise', () => {
  const shot = { name: 'gate', pictures: 60, place: 'gate' };
  const how = { width: 1920, height: 1080, fps: 60, page: '<script src="/a1b2.js">' };
  assert.equal(shotKey(shot, how), shotKey({ ...shot }, { ...how }));
  assert.notEqual(shotKey(shot, how), shotKey({ ...shot, pictures: 61 }, how));
  assert.notEqual(shotKey(shot, how), shotKey(shot, { ...how, page: '<script src="/c3d4.js">' }));
});
