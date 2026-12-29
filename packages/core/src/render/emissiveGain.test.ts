import { mat4 } from 'gl-matrix';
import { expect, test } from 'vitest';

import { Renderer } from './backend/webgl2/renderer.ts';
import { Camera } from './camera.ts';
import { emissiveGainOf, resolveEmission } from './emissiveGain.ts';
import { createEnvironment } from './environment.ts';
import { createMeshInstances } from './instances.ts';
import { resolveRenderQuality } from './renderQuality.ts';
import { recordingGl } from './rendererHarness.ts';
import { flatFrag } from './shaders/flat/index.ts';

test('A MATERIAL THAT NAMES NO GAIN SHINES AS THE PASS SAYS, to the last bit', () => {
  for (const pass of [1, 0.1, 1.4, 1 / 3, 0]) {
    const out = resolveEmission(pass, 0.7, 1, new Float32Array(3));
    expect(out[0]).toBe(Math.fround(pass));
    expect(out[1]).toBe(Math.fround(0.7));
    expect(out[2]).toBe(1);
  }
  expect(emissiveGainOf(null)).toBe(1);
  expect(emissiveGainOf({})).toBe(1);
});

test('A GAIN IS HELD AT NOTHING OR MORE, and one that is no number is no gain', () => {
  expect(emissiveGainOf({ emissiveGain: 0 })).toBe(0);
  expect(emissiveGainOf({ emissiveGain: 2.5 })).toBe(2.5);
  expect(emissiveGainOf({ emissiveGain: -1 })).toBe(0);
  expect(emissiveGainOf({ emissiveGain: Number.NaN })).toBe(1);
  expect(emissiveGainOf({ emissiveGain: Number.POSITIVE_INFINITY })).toBe(1);
});

test('AND IT MULTIPLIES WHAT THE PASS HAS, the night side with it', () => {
  expect([...resolveEmission(2, 0.5, 0.25, new Float32Array(3))]).toEqual([0.5, 0.5, 0.25]);
  const night = flatFrag({ pointShadows: 0, nightEmissive: true } as never).replace(/\s+/g, ' ');
  expect(night).toContain('uNightEmissive * uEmission.z * vEmissive');
});

const TRIANGLE = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9).fill(1),
  emissive: new Float32Array(3).fill(1),
  indices: new Uint32Array([0, 1, 2]),
} as never;

test('ON WEBGL2 A MATERIAL’S GAIN REACHES THE PROGRAM OF A BATCH, and leaves with the material', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uEmission'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = renderer.createMesh(TRIANGLE);
  const batch = renderer.createInstanced(mesh, 1);
  const placed = createMeshInstances(1);
  placed.count = 1;
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment({ emissiveGain: 2, nightFactor: 0.5 });
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  renderer.uploadInstanced(batch, placed);

  /** What `uEmission` was last written as in the program a draw ran, by every program there is. */
  const held = new Map<unknown, number[]>();
  let program: unknown = null;
  let read = 0;
  const drawnWith = (draw: () => void): number[] => {
    draw();
    renderer.setAmbientSH(null); // lets a draw that is held back go
    let seen: number[] = [];
    for (; read < calls.length; read += 1) {
      const call = calls[read] as (typeof calls)[number];
      if (call.name === 'useProgram') program = call.args[0];
      if ((call.args[0] as { name?: string } | null)?.name === 'uEmission')
        held.set(program, [...(call.args[1] as Float32Array)]);
      if (call.name.startsWith('draw') && call.name !== 'drawBuffers')
        seen = held.get(program) ?? [];
    }
    return seen;
  };
  const model = mat4.create();
  expect(drawnWith(() => renderer.drawInstanced(batch, placed))).toEqual([2, 0.5, 1]);
  renderer.setMaterial({ emissiveGain: 0.25 });
  expect(drawnWith(() => renderer.drawMesh(mesh, model))).toEqual([0.5, 0.5, 0.25]);
  expect(drawnWith(() => renderer.drawInstanced(batch, placed))).toEqual([0.5, 0.5, 0.25]);
  /* The setter's is the pass's, and the material's lies on it whichever came first. */
  renderer.setEmissiveGain(4);
  expect(drawnWith(() => renderer.drawInstanced(batch, placed))).toEqual([1, 0.5, 0.25]);
  renderer.setMaterial(null);
  expect(drawnWith(() => renderer.drawInstanced(batch, placed))).toEqual([4, 0.5, 1]);
  /* And a pass begins from the environment's, whatever the one before it left. */
  renderer.setMaterial({ emissiveGain: 0 });
  renderer.bindMeshPass(camera, env);
  expect(drawnWith(() => renderer.drawInstanced(batch, placed))).toEqual([2, 0.5, 1]);
});
