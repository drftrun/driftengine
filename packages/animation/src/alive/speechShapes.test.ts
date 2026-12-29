import { describe, expect, it } from 'vitest';
import type { MeshData } from '@driftengine/drft';

import { DROPS, HALF, MIDDLE, pointOf, SHEET, talkingHead } from './speechFixture.ts';
import { lipsOf, speechShapes } from './speechShapes.ts';

const WHICH = { jaw: 'jaw', smile: 'smile', press: 'press' };
const head = talkingHead();
const lips = lipsOf(head, WHICH);
const { round, bite } = speechShapes(head, lips);
type V = [number, number, number];
const of = (all: Float32Array, v: number): V => Array.from(all.subarray(v * 3, v * 3 + 3)) as V;
/** A point with so much of the jaw and all of a shape, from the middle of the lips. */
const shown = (shape: Float32Array, v: number, open: number): V =>
  of(head.positions, v).map(
    (each, c) =>
      each - MIDDLE[c]! + shape[v * 3 + c]! + open * head.morphTargets![(v * 3 + 0) * 3 + c]!,
  ) as V;
/** The last column of the slit to the right, where the two lips meet, and the middle one. */
const [CORNER, MID] = [38, 28];

describe('the two shapes many heads are without', () => {
  it('FINDS THE LIPS BY WHAT MOVES THEM, of a head of any size that looks any way', () => {
    const said = (mesh: MeshData, size: number, front: V, up: V): void => {
      const found = lipsOf(mesh, { ...WHICH, front, up });
      expect(found.jaw).toBe(0);
      expect(found.half / size).toBeGreaterThan(HALF * 0.85);
      expect(found.half / size).toBeLessThan(HALF * 1.15);
      expect(found.drops / size / DROPS).toBeGreaterThan(0.85);
      expect(found.drops / size / DROPS).toBeLessThan(1.01);
    };
    said(head, 1, [0, 0, 1], [0, 1, 0]);
    said(talkingHead(100), 100, [0, 0, 1], [0, 1, 0]);
    /* A chin that goes a little way with the lips that are pressed is no part of them. */
    [0.001, 0.0015, 0.004].forEach((most, c) =>
      expect(Math.abs(lips.middle[c]! - MIDDLE[c]!), `${c}`).toBeLessThan(most),
    );
    /* As a file made with z up has it: what was up is +z and it looks along -y. */
    const lying = (all: Float32Array): Float32Array =>
      Float32Array.from(all, (_, i) => [all[i], -all[i + 1]!, all[i - 1]][i % 3] as number);
    const turned = {
      ...head,
      positions: lying(head.positions),
      morphTargets: lying(head.morphTargets!),
    };
    said(turned, 1, [0, -1, 0], [0, 0, 1]);
    const made = speechShapes(
      turned,
      lipsOf(turned, { ...WHICH, front: [0, -1, 0], up: [0, 0, 1] }),
    );
    lying(round).forEach((each, i) => expect(Math.abs(made.round[i]! - each)).toBeLessThan(1e-6));
  });

  it('DRAWS A MOUTH TOGETHER AND OUT, and opens none beside it', () => {
    const [left, right] = [
      shown(round, pointOf(true, 0, 56 - CORNER), 0.3),
      shown(round, pointOf(true, 0, CORNER), 0.3),
    ];
    const wide = right[0] - left[0];
    expect(wide / (2 * HALF)).toBeGreaterThan(0.4);
    expect(wide / (2 * HALF)).toBeLessThan(0.7);
    /* What is open between them is a good half as high as it is wide, and with the jaw alone it is a sixth. */
    const high = (shape: Float32Array): number =>
      shown(shape, pointOf(true, 0, MID), 0.3)[1] - shown(shape, pointOf(false, 0, MID), 0.3)[1];
    expect(high(round) / wide).toBeGreaterThan(0.5);
    expect(high(new Float32Array(round.length)) / (2 * HALF)).toBeLessThan(0.17);
    for (const isUpper of [true, false])
      expect(of(round, pointOf(isUpper, 2, MID))[2]).toBeGreaterThan(0.2 * HALF);
    for (let v = 0; v < 2 * SHEET; v += 1) {
      const [x] = shown(new Float32Array(round.length), v, 0);
      if (Math.abs(x) > 2.6 * HALF) expect(Math.hypot(...of(round, v))).toBeLessThan(0.0015);
    }
    /* A corner is drawn in and goes neither up nor down. */
    for (const shape of [round, bite])
      expect(Math.abs(of(shape, pointOf(true, 0, CORNER))[1])).toBeLessThan(0.0002);
    /* Beside the mouth the two lips are one skin, and stay so. */
    for (const shape of [round, bite])
      for (let column = 0; column < 57; column += 1) {
        if (column > 56 - CORNER - 1 && column < CORNER + 1) continue;
        const [a, b] = [pointOf(true, 0, column), pointOf(false, 0, column)];
        expect(
          Math.hypot(...of(shape, a).map((each, c) => each - of(shape, b)[c]!)),
          `${column}`,
        ).toBeLessThan(1e-4);
      }
  });

  it('TAKES THE LOWER LIP UP AND IN UNDER THE UPPER, and nothing else anywhere', () => {
    const [upper, lower] = [
      shown(bite, pointOf(true, 2, MID), 0.05),
      shown(bite, pointOf(false, 0, MID), 0.05),
    ];
    expect(of(bite, pointOf(false, 0, MID))[2]).toBeLessThan(-0.15 * HALF);
    expect(lower[1]).toBeGreaterThan(-0.0005);
    expect(lower[2]).toBeLessThan(upper[2] - 0.004);
    for (let v = 0; v < SHEET; v += 1) expect(of(bite, v)[1]).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(...of(bite, pointOf(false, 14, MID)))).toBeLessThan(0.001);
  });

  it('leaves the back of a head where it is, which is as high as its lips and as near the middle', () => {
    const back = {
      ...head,
      positions: new Float32Array([MIDDLE[0] + 0.01, MIDDLE[1], MIDDLE[2] - 0.2]),
      morphTargets: new Float32Array(9),
    };
    const both = speechShapes(back, lips);
    expect([...both.round, ...both.bite]).toEqual(Array(6).fill(0));
  });

  it('SAYS WHICH SHAPE IS NOT THERE, or moves nothing it could go by', () => {
    expect(() => lipsOf(head, { ...WHICH, jaw: 'jawOpen' })).toThrow('jaw, smile, press');
    const still = {
      ...head,
      morphTargets: head.morphTargets!.map((each, i) => (i % 9 < 6 ? each : 0)),
    };
    expect(() => lipsOf(still, WHICH)).toThrow('press');
  });
});
