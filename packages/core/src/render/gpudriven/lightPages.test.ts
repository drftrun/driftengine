import { expect, it } from 'vitest';
import type { GpuDrivenMaterial } from '../backend/webgpu/gpuDrivenPass.ts';
import { LIGHT_PAGES_WGSL, checkLightPages, packLightUv, unpackLightUv } from './lightPages.ts';
import { litColour } from './lit.ts';
import {
  GPU_DRIVEN_MATERIAL_FLOATS,
  MATERIAL_LIGHT_PAGE,
  writeMaterialTable,
} from './materialTable.ts';

it('A PLACE ON A PAGE GOES INTO ONE FLOAT AND BACK, to an eighth of a texel of the largest page, and is never a number a device may make another of', () => {
  for (let k = 0; k <= 4096; k += 1) {
    const [u, v] = [k / 4096, 1 - k / 4096];
    const packed = packLightUv(u, v);
    /* Neither nothing nor no number, nor one so small that it is taken for nothing. */
    expect(Number.isFinite(packed) && Math.abs(packed) >= 2 ** -126).toBe(true);
    /* And the same after a stay in a buffer of floats. */
    const [a, b] = unpackLightUv(Float32Array.of(packed)[0]!);
    expect(Math.abs(a - u) * 4096).toBeLessThan(0.125);
    expect(Math.abs(b - v) * 4096).toBeLessThan(0.125);
  }
  expect(LIGHT_PAGES_WGSL).toContain('- 128.0) / 32511.0');
});

it('A MATERIAL SAYS WHICH PAGE IT WEARS AND WHAT THAT HOLDS, and one that wears none says nought', () => {
  const plain: GpuDrivenMaterial = { tint: [1, 1, 1], emissive: 0 };
  const table = new Float32Array(
    writeMaterialTable(
      [plain, { ...plain, lightPage: 0 }, { ...plain, lightPage: 3, lightHolds: ['sun', 'sky'] }],
      new Uint32Array(12),
      3,
    ),
  );
  const said = [0, 1, 2].map((m) => table[m * GPU_DRIVEN_MATERIAL_FLOATS + MATERIAL_LIGHT_PAGE]!);
  expect(said.slice(0, 2)).toEqual([0, 1]);
  /* 1 is the sun and 4 what comes from every side. */
  expect([said[2]! & 255, said[2]! >> 8]).toEqual([4, 5]);
});

it('PAGES OF TWO SIZES ARE REFUSED, by which one it is', () => {
  const page = (width: number) => ({
    width,
    height: 8,
    irradiance: new Uint32Array(width * 8),
    direction: new Uint8Array(width * 32),
  });
  expect(() => checkLightPages([page(8), page(8)])).not.toThrow();
  expect(() => checkLightPages([page(8), page(16)])).toThrow('page 1 is 16 by 8');
});

it('A PAGE THAT HOLDS THE SKY TAKES THE PLACE OF IT, and a metal keeps what it stands on', () => {
  const surface = {
    albedo: [0.5, 0.5, 0.5],
    normal: [0, 1, 0],
    toEye: [0, 1, 0],
    roughness: 1,
    specular: 0,
    emissive: 0,
  } as const;
  const room = {
    lightDir: [0, 1, 0],
    lightColour: [0, 0, 0],
    sky: [0.4, 0.4, 0.4],
    ground: [0.4, 0.4, 0.4],
  } as const;
  const red = (more: object): number =>
    litColour({ ...surface, ...more } as never, room as never, [0, 0, 0] as never)[0]!;
  expect(red({})).toBeCloseTo(0.2, 5);
  expect(red({ baked: [0.6, 0, 0] })).toBeCloseTo(0.2 + 0.3, 5);
  expect(red({ baked: [0.6, 0, 0], ambientHeld: 1 })).toBeCloseTo(0.3, 5);
  expect(red({ metalness: 1, ambientHeld: 1 })).toBeCloseTo(red({ metalness: 1 }), 5);
});
