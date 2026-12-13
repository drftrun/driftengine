import { describe, expect, it } from 'vitest';
import { buildPlumeGeometry, leanPlume, PLUME_VERTS, scalePlume } from './plumeGeometry.ts';
import { createGpuPlumes } from './backend/webgpu/plumePass.ts';

const PLUMES = [
  { x: 0, y: 0, z: 0, width: 1, height: 2 },
  { x: 5, y: 0, z: 0, width: 3, height: 8 },
  { x: 9, y: 0, z: 0, width: 0.5, height: 1 },
];

describe('one plume of a batch', () => {
  it('SCALES FROM ITS OWN SIZE, never a neighbour’s, and back to it exactly', () => {
    const { sizes } = buildPlumeGeometry(PLUMES);
    const base = Float32Array.from(sizes);
    const at = scalePlume(sizes, base, 1, 0.5);
    expect(at).toBe(1 * PLUME_VERTS * 2);
    expect([sizes[at], sizes[at + 1]]).toEqual([1.5, 4]);
    expect([sizes[at + 14], sizes[at + 15]]).toEqual([1.5, 4]);
    expect([sizes[0], sizes[1]]).toEqual([1, 2]);
    scalePlume(sizes, base, 1, 0);
    scalePlume(sizes, base, 1, 1);
    expect(sizes).toEqual(base);
  });

  it('leans alone, and an index outside the batch writes nothing', () => {
    const { winds } = buildPlumeGeometry(PLUMES);
    expect(leanPlume(winds, 2, 1.5, -2)).toBe(2 * PLUME_VERTS * 2);
    expect(Array.from(winds.subarray(0, 2 * PLUME_VERTS * 2)).every((v) => v === 0)).toBe(true);
    for (let v = 0; v < PLUME_VERTS; v++) {
      expect([winds[32 + v * 2], winds[33 + v * 2]]).toEqual([1.5, -2]);
    }
    expect(leanPlume(winds, 3, 1, 1)).toBe(-1);
    expect(leanPlume(winds, -1, 1, 1)).toBe(-1);
  });

  it('IS WHAT WEBGPU UPLOADS: a batch of unlike plumes keeps each one its own size', () => {
    const writes: { label: string; at: number; data: number[] }[] = [];
    const device = {
      createBuffer: ({ label }: { label: string }) => ({ label, destroy: () => undefined }),
      queue: {
        writeBuffer: (
          buffer: { label: string },
          at: number,
          data: Float32Array,
          from = 0,
          n = data.length,
        ) =>
          writes.push({
            label: buffer.label,
            at,
            data: Array.from(data.subarray(from, from + n)),
          }),
      },
    } as unknown as GPUDevice;
    const plumes = createGpuPlumes(
      device,
      buildPlumeGeometry(PLUMES),
      'fire',
      'additive',
      0,
      0,
      [1, 1, 1],
    );
    writes.length = 0;
    plumes.setScale(1, 1);
    expect(writes).toHaveLength(1);
    expect(writes[0]?.at).toBe(1 * PLUME_VERTS * 2 * 4);
    expect(writes[0]?.data.slice(0, 2)).toEqual([3, 8]);
    plumes.setWind(2, 4, 5);
    expect(writes[1]?.at).toBe(2 * PLUME_VERTS * 2 * 4);
    expect(writes[1]?.data.slice(0, 2)).toEqual([4, 5]);
  });
});
