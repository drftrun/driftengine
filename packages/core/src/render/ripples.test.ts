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

  it('A LEVEL FIELD IS A FACE STRAIGHT UP and no foam, from the first', () => {
    const field = new RippleField(16, 4);
    expect([...field.texels.subarray(0, 4)]).toEqual([128, 128, 0, 0]);
    expect([...(field.levels.at(-1) as Uint8Array)]).toEqual([128, 128, 0, 0]);
  });

  it('WATER NOTHING TOUCHES IS NOT WORKED OUT, so a scene with a still sea pays nothing for what could cross it', () => {
    const field = new RippleField(64, 12);
    field.follow(0, 0);
    for (let i = 0; i < 10; i += 1) field.step(1 / 60);
    expect([field.calm, field.revision]).toEqual([true, 0]);
    field.push(0, 0, 0.3, 0.05);
    field.step(1 / 60);
    expect([field.calm, field.revision]).toEqual([false, 1]);
  });

  it('A RING THAT CAN NO LONGER BE SEEN IS OVER: the water is level in its texels, they stop changing, and it can be marked again', () => {
    const field = new RippleField(64, 12);
    field.follow(0, 0);
    field.push(0, 0, 0.3, 0.05);
    field.churn(1, 1, 0.5, 1);
    for (let i = 0; i < 60 * 30 && !field.calm; i += 1) field.step(1 / 60);
    expect(field.calm).toBe(true);
    const level = [...field.texels].every((value, i) => value === (i % 4 < 2 ? 128 : 0));
    expect([level, field.heightAt(0, 0), field.foamAt(1, 1)]).toEqual([true, 0, 0]);
    const { revision } = field;
    for (let i = 0; i < 10; i += 1) field.step(1 / 60);
    expect(field.revision).toBe(revision);
    field.churn(0, 0, 0.5, 1);
    field.step(1 / 60);
    expect([field.calm, field.revision]).toEqual([false, revision + 1]);
  });

  it('what is in it when it moves goes with it, whichever way, and what comes in is calm', () => {
    const field = new RippleField(32, 8);
    field.follow(0, 0);
    field.churn(1, -1, 1, 1);
    for (const [x, z] of [
      [1, 0],
      [1, 1],
      [-1, -1.5],
    ] as const) {
      field.follow(x, z);
      expect([field.foamAt(1, -1) > 0.8, field.foamAt(x + 3.6, z + 3.6)]).toEqual([true, 0]);
    }
  });
});
