import { expect, test } from 'vitest';
import { hanging } from './fixture.ts';
import { ledBy } from './led.ts';

test('A LOCK GOES AS FAR AS THE GUIDE IT WAS TOLD TO GO AFTER, and is in the box that says so', () => {
  const locks = hanging(4);
  const wide = locks.steps * 3;
  /* Two guides that are no locks of the cut themselves. */
  const combed = { line: new Float32Array(wide * 2).fill(0.1), out: new Float32Array(wide * 2) };
  const led = ledBy(locks, combed, [0, 1, 1], [0, 0, 1]);
  expect(led.count).toBe(2);
  const bytes = led.ties();
  const [whole, part] = [new Uint32Array(bytes), new Float32Array(bytes)];
  expect([...whole.subarray(0, 4)]).toEqual([0, 0, 0, 0]);
  expect([...part.subarray(4, 8)]).toEqual([1, 0, 0, 0]);
  expect([...whole.subarray(8, 11)]).toEqual([1, 0, 1]);
  expect([...part.subarray(12, 16)]).toEqual([0.5, 0.5, 0, 0]);
  const now = combed.line.map((x, i) => x + (i % 3 === 1 && i >= wide ? 0.25 : 0));
  const into = new Float32Array(locks.steps * 2 * 8);
  led.send(now, combed.out, into);
  expect(into[1]).toBe(0);
  expect(into[locks.steps * 8 + 1]).toBeCloseTo(0.25, 6);
  const boxes = led.boxes({ guideLine: now });
  /* The second guide's first place: round the second lock's first place, a quarter of a metre higher. */
  const b = (1 + locks.steps) * 6;
  expect(boxes[b + 1]).toBeCloseTo((locks.line[wide + 1] as number) + 0.25, 5);
  /* And what nobody named stays where it was combed. */
  expect(boxes[1]).toBeCloseTo(
    Math.min(
      ...[2, 3].flatMap((k) =>
        Array.from({ length: locks.steps }, (_, s) => locks.line[k * wide + s * 3 + 1] as number),
      ),
    ),
    5,
  );
});

test('what cannot be is said, and not drawn somewhere', () => {
  const locks = hanging(2);
  const wide = locks.steps * 3;
  const combed = { line: new Float32Array(wide), out: new Float32Array(wide) };
  expect(() => ledBy(locks, combed, [0], [1])).toThrow(/after guide 1, and there are 1/);
  expect(() => ledBy(locks, combed, [2], [0])).toThrow(/no lock 2/);
  expect(() => ledBy(locks, combed, [0, 0, 0, 0], [0, 0, 0, 0])).toThrow(/more than 3/);
});
