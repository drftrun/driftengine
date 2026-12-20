import { expect, test } from 'vitest';

import { Reel } from './reel.ts';

const half = (degrees: number): readonly [number, number] => {
  const angle = (degrees * Math.PI) / 360;
  return [Math.sin(angle), Math.cos(angle)];
};
/** A quaternion about the upright. */
const about = (degrees: number): number[] => {
  const [s, c] = half(degrees);
  return [0, s, 0, c];
};
const degreesOf = (q: ArrayLike<number>): number =>
  (2 * Math.atan2(q[1] as number, q[3] as number) * 180) / Math.PI;

test('ANY MOMENT BETWEEN TWO PICTURES IS READ BACK, each number the way its kind goes', () => {
  const reel = new Reel({ pictures: 8 });
  const track = reel.track([
    { kind: 'value', count: 2 },
    { kind: 'turn', count: 1 },
    { kind: 'angle', count: 1 },
    { kind: 'step', count: 1 },
  ]);
  expect(track.width).toBe(8);
  /* A turn of ninety degrees written the long way round, and a heading that passes half a circle. */
  expect(reel.begin(10)).toBe(true);
  track.put([0, 4, ...about(0), 3, 1]);
  reel.begin(12);
  track.put([2, 8, ...about(90).map((v) => -v), -3, 5]);

  const out = new Float32Array(8);
  reel.seek(10.5);
  expect(track.read(out)).toBe(true);
  expect([out[0], out[1]]).toEqual([0.5, 5]);
  /* A quarter of the way round the arc is a quarter of the angle, which a straight line is half a degree off. */
  expect(degreesOf(out.subarray(2, 6))).toBeCloseTo(22.5, 3);
  expect(Math.hypot(...out.subarray(2, 6))).toBeCloseTo(1, 6);
  expect(out[6]).toBeCloseTo(3 + (Math.PI * 2 - 6) / 4, 5);
  expect(out[7]).toBe(1);
  reel.seek(11.5);
  track.read(out);
  expect(out[7]).toBe(5);
  /* Past either end it is that end, so a replay that runs a little over holds its last picture. */
  for (const [at, is] of [
    [0, 0],
    [99, 2],
  ] as const) {
    reel.seek(at);
    expect(track.read(out)).toBe(true);
    expect(out[0]).toBe(is);
  }
});

test('THE OLDEST PICTURE IS WRITTEN OVER, and no more than one is kept for each stretch of time', () => {
  const reel = new Reel({ pictures: 4, apart: 0.9 });
  const track = reel.track([{ kind: 'value', count: 1 }]);
  const out = new Float32Array(1);
  let kept = 0;
  /* A screen three times as quick as the steps. */
  for (let i = 0; i <= 30; i += 1) {
    if (!reel.begin(i / 3)) continue;
    kept += 1;
    track.put([i / 3]);
  }
  expect(kept).toBe(11);
  expect([reel.from, reel.to, reel.pictures]).toEqual([7, 10, 4]);
  for (const at of [7, 8.25, 9.9]) {
    reel.seek(at);
    track.read(out);
    expect(out[0]).toBeCloseTo(at, 5);
  }
});

test('WHAT CAME LATE IS NOT THERE BEFORE IT CAME, what left is there until it did, and a jump is not travelled', () => {
  const reel = new Reel({ pictures: 8 });
  const [stays, comes, goes] = [0, 1, 2].map(() => reel.track([{ kind: 'value', count: 1 }]));
  for (let at = 0; at < 6; at += 1) {
    reel.begin(at);
    stays?.put([at < 3 ? 0 : 100], at === 3);
    if (at >= 3) comes?.put([at]);
    if (at < 3) goes?.put([at]);
  }
  const out = new Float32Array(1);
  const at = (moment: number, track = stays): number | null => {
    reel.seek(moment);
    return track?.read(out) === true ? (out[0] as number) : null;
  };
  expect([at(2.4), at(2.6)]).toEqual([0, 100]);
  expect([at(2.4, comes), at(2.6, comes), at(4.5, comes)]).toEqual([null, 3, 4.5]);
  expect([at(1.5, goes), at(2.4, goes), at(2.6, goes)]).toEqual([1.5, 2, null]);
});

test('TIME THAT GOES ON FROM AN EARLIER MOMENT FORGETS WHAT CAME AFTER IT, and goes on from there', () => {
  const reel = new Reel({ pictures: 5 });
  const track = reel.track([{ kind: 'value', count: 1 }]);
  const gone = reel.track([{ kind: 'value', count: 1 }]);
  for (let at = 0; at < 9; at += 1) {
    reel.begin(at);
    track.put([at]);
    gone.put([at]);
  }
  reel.cut(6);
  expect([reel.from, reel.to]).toEqual([4, 6]);
  /* Where the pictures that were forgotten stood, and without one of the two tracks. */
  for (const at of [6.5, 7.5]) {
    reel.begin(at);
    track.put([-at]);
  }
  const out = new Float32Array(1);
  reel.seek(7);
  expect(track.read(out)).toBe(true);
  expect(out[0]).toBe(-7);
  expect(gone.read(out)).toBe(false);
  /* A picture of a moment before the last is the same thing said at once. */
  reel.begin(5);
  expect(reel.to).toBe(5);
});

test('ROOM THAT IS HANDED BACK IS HANDED ON, with nothing in it of who had it', () => {
  const reel = new Reel({ pictures: 3 });
  const first = reel.track([{ kind: 'value', count: 4 }]);
  reel.begin(0);
  first.put([9, 9, 9, 9]);
  reel.release(first);
  const second = reel.track([{ kind: 'turn', count: 1 }]) as typeof first & {
    numbers: Float32Array;
  };
  expect(second.numbers).toBe((first as typeof second).numbers);
  reel.seek(0);
  expect(second.read(new Float32Array(4))).toBe(false);
});
