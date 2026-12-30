import { describe, expect, it } from 'vitest';
import { packPlane, unpackPlane } from './planes.ts';

const from = (length: number, one: (i: number) => number): Uint8Array =>
  Uint8Array.from({ length }, (_, i) => one(i));
/** The same numbers every time, spread over a byte. */
const noise = (i: number): number => (Math.imul(i + 1, 2654435761) >>> 13) & 255;

describe('a plane of bytes', () => {
  it('COMES BACK AS IT WAS, whatever is in it', () => {
    const planes = {
      nothing: new Uint8Array(0),
      one: Uint8Array.of(7),
      same: from(1000, () => 9),
      noughts: new Uint8Array(100_000),
      noise: from(5000, noise),
      two: from(4000, (i) => (i % 3 === 0 ? 1 : 0)),
      small: from(20_000, (i) => (noise(i) > 200 ? noise(i + 7) & 3 : 0)),
      /* One of them a million times rarer than the next, which without a limit is a code of twenty bits. */
      uneven: from(2 ** 17, (i) => 31 - Math.clz32(i + 1)),
      'a stretch to the end': from(70_000, (i) => (i < 5 ? i : 0)),
    };
    for (const [name, bytes] of Object.entries(planes)) {
      const packed = packPlane(bytes);
      expect(packed.length, name).toBeLessThanOrEqual(bytes.length + 2);
      expect(unpackPlane(packed, bytes.length), name).toEqual(bytes);
    }
    expect(packPlane(planes.noughts).length).toBe(2);
    expect(packPlane(planes.small).length).toBeLessThan(5500);
  });

  it('IS REFUSED WHERE IT WAS CUT SHORT, and never read past its end', () => {
    const packed = packPlane(from(3000, (i) => noise(i) & 15));
    for (const length of [0, 1, 40, 141, packed.length - 1])
      expect(() => unpackPlane(packed.subarray(0, length), 3000), String(length)).toThrow();
  });
});
