import { expect, test, vi } from 'vitest';

import { cullInstances } from './instanceCull.ts';
import {
  INSTANCE_FLOATS,
  createMeshInstances,
  packInstances,
  untinted,
  warnUngiven,
} from './instances.ts';

test('a batch allocates both arrays at capacity and starts empty', () => {
  const instances = createMeshInstances(4);
  expect(instances.models.length).toBe(64);
  expect(instances.tints.length).toBe(12);
  expect(instances.capacity).toBe(4);
  expect(instances.count).toBe(0);
});

test('packing lays the placement by rows, then the cell, then the tint, one stride apart', () => {
  const instances = createMeshInstances(2);
  instances.models.set(
    Array.from({ length: 16 }, (_, i) => i),
    0,
  );
  instances.models.set(
    Array.from({ length: 16 }, (_, i) => 100 + i),
    16,
  );
  instances.tints.set([1, 2, 3], 0);
  instances.tints.set([4, 5, 6], 3);
  instances.count = 2;

  const out = new Float32Array(2 * INSTANCE_FLOATS);
  packInstances(instances, out);

  /* The matrix's top three rows, its translation at the end of each, and then the whole texture. */
  const placed = (base: number): number[] => [
    ...[0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14].map((at) => base + at),
    ...[1, 1, 0, 0],
  ];
  expect(Array.from(out.subarray(0, 16))).toEqual(placed(0));
  expect(Array.from(out.subarray(16, 19))).toEqual([1, 2, 3]);
  expect(Array.from(out.subarray(INSTANCE_FLOATS, INSTANCE_FLOATS + 16))).toEqual(placed(100));
  expect(Array.from(out.subarray(INSTANCE_FLOATS + 16, INSTANCE_FLOATS + 19))).toEqual([4, 5, 6]);
});

/*
 * **An instance's texture cell is four numbers of its own**, scale u, scale v, offset u, offset v: a
 * flipbook's frame or an atlas's picture, read beside the placement and by nothing that has no picture.
 */
test('AN INSTANCE’S TEXTURE CELL LIES BESIDE ITS PLACEMENT, AND A CULLED COPY KEEPS IT', () => {
  const instances = { ...createMeshInstances(2), uvRegions: new Float32Array(8) };
  instances.models.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 6, 7, 1], 0);
  instances.models.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 8, 9, 10, 1], 16);
  instances.uvRegions.set([0.25, 0.5, 0.75, 0, 0.25, 0.5, 0, 0.5]);
  instances.count = 2;
  const out = new Float32Array(2 * INSTANCE_FLOATS);
  packInstances(instances, out);
  const row = (at: number): number[] =>
    [out[at + 12], out[at + 13], out[at + 14], out[at + 15]].map(Number);
  expect(row(0)).toEqual([0.25, 0.5, 0.75, 0]);
  expect(row(INSTANCE_FLOATS)).toEqual([0.25, 0.5, 0, 0.5]);
  expect([out[3], out[7], out[11]], 'the placement is untouched').toEqual([5, 6, 7]);

  /* Behind a frustum that keeps only the second: its cell goes with it. */
  const kept = { ...createMeshInstances(2), uvRegions: new Float32Array(8) };
  const frustum = new Float32Array(24);
  for (let plane = 0; plane < 6; plane++) frustum[plane * 4 + 3] = 1;
  frustum[0] = 1;
  frustum[3] = -7.5;
  const dot = {
    min: new Float32Array([-0.05, -0.05, -0.05]),
    max: new Float32Array([0.05, 0.05, 0.05]),
    centre: new Float32Array([0, 0, 0]),
    radius: 0.1,
  };
  cullInstances(instances, dot, frustum, kept);
  expect(kept.count).toBe(1);
  expect(Array.from(kept.uvRegions.subarray(0, 4))).toEqual([0.25, 0.5, 0, 0.5]);
});

/*
 * The tail is not written, which is what makes a batch reusable between frames: a frame drawing
 * two instances of a batch sized for ten must not upload the eight it is not drawing, and must
 * not have last frame's tenth instance reappear because the count went back up.
 */
test('packing writes nothing past the live count', () => {
  const instances = createMeshInstances(3);
  instances.models.fill(7);
  instances.tints.fill(7);
  instances.count = 1;

  const out = new Float32Array(3 * INSTANCE_FLOATS).fill(-1);
  packInstances(instances, out);

  expect(out[0]).toBe(7);
  expect(out[INSTANCE_FLOATS]).toBe(-1);
});

test('a count past capacity packs only what the arrays hold', () => {
  const instances = createMeshInstances(1);
  instances.count = 5;
  const out = new Float32Array(1 * INSTANCE_FLOATS);
  expect(() => packInstances(instances, out)).not.toThrow();
});

/*
 * **An instance's opacity rides the float the stride was padded with**, so a draw carrying
 * particles that fade at different rates is one draw rather than a batch per level of opacity. A
 * batch with no opacities — a caller's own literal from before they existed — packs 1, which is
 * what every instance was; and a culled batch keeps each survivor's own.
 */
test('AN INSTANCE CARRIES ITS OWN OPACITY IN THE TWENTIETH FLOAT, 1 WHERE NONE WAS GIVEN', () => {
  const instances = createMeshInstances(2);
  expect(Array.from(instances.alphas ?? [])).toEqual([1, 1]);
  instances.alphas?.set([0.25, 0.75]);
  instances.count = 2;
  const out = new Float32Array(2 * INSTANCE_FLOATS);
  packInstances(instances, out);
  expect(out[19]).toBe(0.25);
  expect(out[INSTANCE_FLOATS + 19]).toBe(0.75);

  const literal = {
    models: new Float32Array(16),
    tints: new Float32Array(3),
    capacity: 1,
    count: 1,
  };
  packInstances(literal, out);
  expect(out[19], 'a batch from before opacities existed').toBe(1);
});

/*
 * **A lightmapped instance's opacity rides its region, in sixty-fourths, and an opaque one is its
 * region to the bit.** The region takes the lane the tint and the opacity would, so the opacity's
 * transparency travels as whole steps of 2 added to the U offset, which is a place in a page and so
 * under 1: 0.5 is 32 steps, 64.125 over an offset of 0.125; nothing is 64, 128.125; and 0.999 rounds
 * to no step at all, which is what keeps a scene with no fades drawing exactly as it did.
 */
test('A LIGHTMAPPED INSTANCE CARRIES ITS OPACITY IN ITS REGION, IN SIXTY-FOURTHS, AND AN OPAQUE ONE ITS REGION TO THE BIT', () => {
  const instances = {
    ...createMeshInstances(4),
    lightmapRegions: new Float32Array([
      0.5, 0.25, 0.125, 0.375, 0.5, 0.25, 0.125, 0.375, 0.5, 0.25, 0.125, 0.375, 0.5, 0.25, 0.125,
      0.375,
    ]),
  };
  instances.alphas?.set([1, 0.5, 0, 0.999]);
  instances.count = 4;
  const out = new Float32Array(4 * INSTANCE_FLOATS);
  packInstances(instances, out);
  const lanes = (i: number): number[] =>
    Array.from(out.subarray(i * INSTANCE_FLOATS + 16, i * INSTANCE_FLOATS + 20));
  expect(lanes(0)).toEqual([0.5, 0.25, 0.125, 0.375]);
  expect(lanes(1)).toEqual([0.5, 0.25, 64.125, 0.375]);
  expect(lanes(2)).toEqual([0.5, 0.25, 128.125, 0.375]);
  expect(lanes(3), 'a hair under opaque is no step').toEqual([0.5, 0.25, 0.125, 0.375]);
});

test('a culled batch keeps each survivor’s own opacity', () => {
  const instances = createMeshInstances(3);
  for (let i = 0; i < 3; i++) {
    instances.models.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i * 100, 0, -5, 1], i * 16);
  }
  instances.alphas?.set([0.1, 0.2, 0.3]);
  instances.count = 3;
  /* Only the first, at the origin, is inside a frustum that is a unit box around it. */
  const frustum = new Float32Array([
    1, 0, 0, 2, -1, 0, 0, 2, 0, 1, 0, 2, 0, -1, 0, 2, 0, 0, 1, 10, 0, 0, -1, 10,
  ]);
  const out = createMeshInstances(3);
  const local = {
    min: new Float32Array([-1, -1, -1]),
    max: new Float32Array([1, 1, 1]),
    centre: new Float32Array(3),
    radius: Math.sqrt(3),
  };
  const kept = cullInstances(instances, local, frustum, out);
  expect(kept).toBe(1);
  expect(out.alphas?.[0]).toBeCloseTo(0.1);
});

test('A BATCH IS UNTINTED ONLY WHERE NO INSTANCE HAS A COLOUR OR AN OPACITY, its last one too', () => {
  const instances = createMeshInstances(3);
  instances.count = 2;
  instances.tints.fill(1);
  expect(untinted(instances)).toBe(true);
  instances.tints[8] = 0.5;
  expect(untinted(instances), 'one past the live ones is not drawn').toBe(true);
  instances.tints[5] = 0.5;
  expect(untinted(instances)).toBe(false);
  instances.tints[5] = 1;
  const alphas = new Float32Array([1, 0.5, 1]);
  expect(untinted({ ...instances, alphas })).toBe(false);
  expect(untinted({ ...instances, lightmapRegions: new Float32Array(12) })).toBe(false);
});

/*
 * The one condition both backends ask, in every way a batch can come to a draw with nothing on the device. A pool that is
 * uploaded once it has something in it is drawn from its first frame, so data with nothing in it is none and not a mistake.
 */
test('A BATCH SAYS IT WAS NEVER GIVEN ITS INSTANCES where its data has some, once, and says what to call', () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const said = (
    given: boolean,
    fill: (into: ReturnType<typeof createMeshInstances>) => void,
  ): string[] => {
    const batch = { given, capacity: 2 };
    const data = createMeshInstances(2);
    fill(data);
    warned.mockClear();
    warnUngiven(batch, data);
    warnUngiven(batch, data);
    return warned.mock.calls.map(([text]) => String(text));
  };
  const filled = said(false, (data) => {
    data.models[0] = 1;
    data.count = 1;
  });
  expect(filled).toHaveLength(1);
  expect(filled[0]).toContain('uploadInstanced(batch, data)');
  expect(filled[0]).not.toContain('data.count');

  const uncounted = said(false, (data) => {
    data.models[0] = 1;
  });
  expect(uncounted).toHaveLength(1);
  expect(uncounted[0], 'and what else is missing').toContain('data.count');

  expect(
    said(false, () => {}),
    'a pool with nothing in it yet',
  ).toEqual([]);
  expect(
    said(true, () => {}),
    'one that was given none',
  ).toEqual([]);
  const full = said(true, (data) => {
    data.count = 1;
  });
  expect(full).toEqual([]);
  warned.mockRestore();
});
