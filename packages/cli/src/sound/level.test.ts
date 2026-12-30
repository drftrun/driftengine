import { expect, test } from 'vitest';
import { measured } from './level.ts';
import { oggOf } from './ogg.ts';

const RATE = 48000;
const tone = (seconds: number, loud: number, hz = 997): Float32Array =>
  Float32Array.from(
    { length: seconds * RATE },
    (_, i) => loud * Math.sin((2 * Math.PI * hz * i) / RATE),
  );

test('LOUDNESS IS THE STANDARD’S: a full tone of 997 Hz in one channel is -3.01 LUFS, and half as high is 6 less', () => {
  expect(measured([tone(3, 1)], RATE).loudness).toBeCloseTo(-3.01, 1);
  expect(measured([tone(3, 0.5)], RATE).loudness).toBeCloseTo(-9.03, 1);
  expect(measured([tone(3, 0.1), tone(3, 0.1)], RATE).loudness).toBeCloseTo(-20, 1);
  /* What the head does not hear well counts for less. */
  expect(measured([tone(3, 1, 40)], RATE).loudness).toBeLessThan(-7);
  /* Silence between is not part of how loud somebody speaks. */
  const spoken = new Float32Array(RATE * 9);
  spoken.set(tone(3, 0.5), RATE * 3);
  expect(measured([spoken], RATE).loudness).toBeGreaterThan(-9.9);
});

test('WHERE SOMETHING IS HEARD, WHAT IS CUT OFF AND WHAT CLICKS are found where they are', () => {
  const samples = new Float32Array(RATE * 2);
  samples.set(tone(1, 0.4), RATE / 2);
  const { from, to, clipped, clicks } = measured([samples], RATE);
  expect(from / RATE).toBeCloseTo(0.5, 2);
  expect(to / RATE).toBeCloseTo(1.5, 2);
  expect([clipped, clicks.length]).toEqual([0, 0]);
  const cut = tone(1, 1.6).map((x) => Math.max(-1, Math.min(1, x)));
  expect(measured([cut], RATE).clipped).toBeGreaterThan(RATE / 4);
  const clicked = tone(1, 0.2, 200);
  clicked[RATE / 4] = 0.9;
  expect(measured([clicked], RATE).clicks[0]).toBeCloseTo(0.25, 3);
  /* A hit out of silence leaps as far, and is what was recorded. */
  const hit = new Float32Array(RATE);
  hit.set(
    tone(0.4, 0.8, 900).map((x, i) => (i === 0 ? 0.7 : x * Math.exp(-i / 4000))),
    RATE / 2,
  );
  expect(measured([hit], RATE).clicks).toEqual([]);
  let seed = 5;
  const noise = tone(1, 0.3, 90);
  for (let i = RATE / 2; i < RATE / 2 + 4000; i++)
    noise[i]! += ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.8;
  expect(measured([noise], RATE).clicks).toEqual([]);
  /* And a sound that is cut into: from one place in a wave to another. */
  const cutInto = tone(1, 0.5, 60);
  cutInto.set(cutInto.slice(200, RATE / 2), RATE / 2);
  expect(measured([cutInto.slice(0, RATE * 0.9)], RATE).clicks).toEqual([0.5]);
});

test('AN OGG FILE SAYS HOW LONG IT IS AND WHAT IS NOT TO BE HEARD OF IT, and is the same for the same packets', () => {
  const packets = Array.from({ length: 121 }, (_, i) => new Uint8Array(200 + (i % 90)).fill(i));
  const file = oggOf({ packets, each: 960, channels: 1, skip: 312, length: 115_000 });
  expect(file).toEqual(oggOf({ packets, each: 960, channels: 1, skip: 312, length: 115_000 }));
  const text = new TextDecoder('latin1').decode(file);
  const pages = [...text.matchAll(/OggS/g)].map(({ index }) => index);
  expect(pages.length).toBeGreaterThan(4);
  const last = new DataView(file.buffer, pages.at(-1)!);
  expect(last.getUint32(6, true)).toBe(115_312);
  expect(last.getUint8(5)).toBe(4);
  expect(text).toContain('OpusHead');
  expect(text.indexOf('OpusTags')).toBeGreaterThan(text.indexOf('OpusHead'));
});
