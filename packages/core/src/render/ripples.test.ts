import { describe, expect, it } from 'vitest';
import { RippleField } from './ripples.ts';

/**
 * How far out the water has begun to move, along +x from a place: the outermost radius still a twentieth as far from level
 * as the most anywhere. In two dimensions a push has no sharp ring; its front runs at the ripple's speed and the rest
 * trails behind it, so the front is what has a speed.
 */
const frontAt = (field: RippleField, x: number, z: number): number => {
  let most = 0;
  for (let r = 0; r < 6; r += field.cell) most = Math.max(most, Math.abs(field.heightAt(x + r, z)));
  let front = 0;
  for (let r = 0; r < 6; r += field.cell)
    if (Math.abs(field.heightAt(x + r, z)) > most / 20) front = r;
  return front;
};

describe('ripples', () => {
  it('SPREAD FROM A PUSH, their front at the speed of a ripple', () => {
    const field = new RippleField(256, 48);
    field.follow(0, 0);
    field.push(0, 0, 0.3, 0.05);
    for (let i = 0; i < 60; i += 1) field.step(1 / 60);
    /* 1.4 m/s for a second: the front near 1.4 m out, a cell or two either side. */
    const r = frontAt(field, 0, 0);
    expect(r).toBeGreaterThan(1.1);
    expect(r).toBeLessThan(1.7);
  });

  it('DIE AWAY, and foam with them', () => {
    const field = new RippleField(128, 24);
    field.follow(0, 0);
    field.push(0, 0, 0.3, 0.05);
    field.churn(3, 3, 0.5, 1);
    const churned = field.foamAt(3, 3);
    for (let i = 0; i < 60; i += 1) field.step(1 / 60);
    /* A second of foam at 0.9 a second: (1 - 0.9/60)^60 of what was churned, which is 0.404 of it. */
    expect(field.foamAt(3, 3) / churned).toBeCloseTo(0.404, 2);
    for (let i = 0; i < 360; i += 1) field.step(1 / 60);
    let most = 0;
    for (let x = -6; x <= 6; x += field.cell) most = Math.max(most, Math.abs(field.heightAt(x, 0)));
    expect(most).toBeLessThan(0.05 * 0.02);
  });

  it('STAY WHERE THEY ARE IN THE WORLD when the field is moved to follow somebody', () => {
    const field = new RippleField(128, 24);
    field.follow(0, 0);
    field.churn(1, 1, 0.4, 1);
    const before = field.foamAt(1, 1);
    field.follow(2.3, -1.7);
    expect(field.foamAt(1, 1)).toBe(before);
    expect(before).toBeGreaterThan(0.9);
  });

  it('PACK A LEVEL FIELD AS A FACE STRAIGHT UP and no foam', () => {
    const field = new RippleField(16, 4);
    field.follow(0, 0);
    field.step(1 / 60);
    expect([...field.texels.subarray(0, 4)]).toEqual([128, 128, 0, 0]);
    expect(field.revision).toBe(1);
  });
});
