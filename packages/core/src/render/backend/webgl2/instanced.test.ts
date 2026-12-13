import { expect, test } from 'vitest';
import { InstancedBatch } from './instanced.ts';
import { createMeshInstances } from '../../instances.ts';
import type { Mesh } from '../../mesh.ts';

const STATIC = 'STATIC_DRAW';
const DYNAMIC = 'DYNAMIC_DRAW';

/** A context that keeps how each buffer was last stored, and what was written to it. */
function fakeGl() {
  let bound: object | null = null;
  const stored = new Map<object, unknown>();
  const gl = {
    ARRAY_BUFFER: 'ARRAY_BUFFER',
    STATIC_DRAW: STATIC,
    DYNAMIC_DRAW: DYNAMIC,
    createBuffer: () => ({}),
    bindBuffer: (_target: unknown, buffer: object) => (bound = buffer),
    bufferData: (_target: unknown, _size: number, usage: unknown) => {
      if (bound !== null) stored.set(bound, usage);
    },
    bufferSubData: () => undefined,
  };
  return { gl: gl as unknown as WebGL2RenderingContext, stored };
}

/**
 * **Where a driver keeps a buffer is the hint's doing**, and a still batch read from where rewritten
 * ones live cost three and a half times as much a frame. See `allocate`.
 */
test('A BATCH THAT STANDS STILL IS STORED AS ONE, and one rewritten every frame as that', () => {
  const { gl, stored } = fakeGl();
  const mesh = { createInstanceArray: () => ({}), drawInstancesThrough: () => undefined };
  const batch = new InstancedBatch(gl, mesh as unknown as Mesh, 4);
  const data = createMeshInstances(4);
  data.count = 4;
  const usage = () => [...stored.values()];

  batch.upload(gl, data, 0);
  for (let frame = 0; frame < 300; frame++) batch.draw(gl, 4, frame);
  expect(usage(), 'placed once').toEqual([STATIC]);

  /* Now and again is still standing still. */
  for (let frame = 300; frame < 600; frame += 10) batch.upload(gl, data, frame);
  expect(usage()).toEqual([STATIC]);

  for (let frame = 600; frame < 620; frame++) batch.upload(gl, data, frame);
  expect(usage(), 'every frame is not').toEqual([DYNAMIC]);
  for (let frame = 620; frame < 700; frame++) batch.draw(gl, 4, frame);
  expect(usage(), 'nor is a pause').toEqual([DYNAMIC]);
  for (let frame = 700; frame < 800; frame++) batch.draw(gl, 4, frame);
  expect(usage(), 'and it comes to rest').toEqual([STATIC]);
});
