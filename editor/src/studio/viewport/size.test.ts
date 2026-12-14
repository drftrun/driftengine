/** A model the size of a street is one drawn in centimetres. */
import { describe, expect, it } from 'vitest';

import { sensibleSize } from './size.ts';

const box = (x: number, y: number, z: number): [number, number, number, number, number, number] => [
  -x / 2,
  0,
  -z / 2,
  x / 2,
  y,
  z / 2,
];

describe('the size a model comes in at', () => {
  it('LEAVES ONE IN METRES ALONE, from a cup to a house', () => {
    expect(sensibleSize(box(0.2, 0.2, 0.2))).toBeNull();
    expect(sensibleSize(box(12, 9, 14))).toBeNull();
  });

  it('TAKES A CAR 497 LONG FOR ONE IN CENTIMETRES, and 4,970 for millimetres', () => {
    const car = sensibleSize(box(497, 109, 187));
    expect(car?.unit).toBe('centimetres');
    expect(car?.height).toBeCloseTo(1.09, 6);
    expect(car?.now).toBeCloseTo(4.97, 6);
    expect(sensibleSize(box(4970, 1090, 1870))?.unit).toBe('millimetres');
  });

  it('makes one nobody can place two metres across, and leaves a flat one as it is', () => {
    expect(sensibleSize(box(1e9, 5e8, 1))?.now).toBeCloseTo(2, 6);
    expect(sensibleSize(box(900, 0, 900))).toBeNull();
  });
});
