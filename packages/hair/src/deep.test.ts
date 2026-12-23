/** Hair has an inside: what lies under other hair has less light than what is over it, and a card by itself has all there is. */
import { describe, expect, it } from 'vitest';
import type { MeshData } from '@driftengine/core';
import { hairDepth, withHairDepth } from './deep.ts';

/** Sheets of cards a centimetre square, one over another so far apart, that look up. */
function sheets(heights: readonly number[], side = 0.1): MeshData {
  const positions: number[] = [];
  const indices: number[] = [];
  const cuts = 10;
  for (const y of heights)
    for (let i = 0; i < cuts; i += 1)
      for (let k = 0; k < cuts; k += 1) {
        const first = positions.length / 3;
        for (const [a, b] of [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 0],
        ] as const)
          positions.push(((i + a) / cuts) * side, y, ((k + b) / cuts) * side);
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(Array.from({ length: count }, () => [0, 1, 0]).flat()),
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
  };
}
/** How open the middle of each sheet is. */
const middles = (mesh: MeshData, count: number, options = {}): number[] => {
  const open = hairDepth(mesh, options);
  const each = open.length / count;
  return Array.from({ length: count }, (_, s) => open[s * each + 4 * 55] as number);
};

describe('how deep in the rest of the hair a point is', () => {
  it('IS LESS LIGHT WITH EVERY CARD THAT IS OVER IT, and nearly all of it on the outside', () => {
    const [low, second, third, top] = middles(sheets([0, 0.01, 0.02, 0.03]), 4) as [
      number,
      number,
      number,
      number,
    ];
    expect(top).toBeGreaterThan(0.85);
    expect(third).toBeLessThan(top - 0.15);
    expect(second).toBeLessThan(third - 0.05);
    expect(low).toBeLessThan(second);
    expect(low).toBeGreaterThanOrEqual(0.08);
  });

  it('is no less for what is under it, since that is the head’s side', () => {
    const [low, top] = middles(sheets([0, 0.01]), 2) as [number, number];
    expect(top).toBeGreaterThan(0.85);
    expect(low).toBeLessThan(0.8);
  });

  it('keeps as much as it is told a card does, and leaves as much as it is told is left', () => {
    const under = (options: object): number =>
      middles(sheets([0, 0.01, 0.02]), 3, options)[0] as number;
    expect(under({ keeps: 0 })).toBeCloseTo(1, 6);
    expect(under({ keeps: 0.9 })).toBeLessThan(under({ keeps: 0.4 }));
    expect(under({ keeps: 0.99, least: 0.5 })).toBeGreaterThanOrEqual(0.5);
  });

  it('is put where the hair model reads it, and what a mesh had beside it stays', () => {
    const mesh = sheets([0, 0.01]);
    const { channel } = withHairDepth(mesh);
    expect([channel?.[0], channel?.[2], channel?.[3]]).toEqual([0, 1, 1]);
    expect(channel?.[1]).toBeCloseTo(hairDepth(mesh)[0] as number, 6);
    const swaying = new Float32Array((mesh.positions.length / 3) * 4).fill(0.25);
    expect(withHairDepth({ ...mesh, channel: swaying }).channel?.[0]).toBe(0.25);
  });

  it('has nothing to say of a mesh with nothing in it', () => {
    const none = {
      positions: new Float32Array(),
      normals: new Float32Array(),
      indices: new Uint32Array(),
    };
    expect(hairDepth(none)).toHaveLength(0);
  });
});
