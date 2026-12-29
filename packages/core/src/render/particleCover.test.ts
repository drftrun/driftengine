import { expect, test } from 'vitest';

import { Camera } from './camera.ts';
import { createEnvironment } from './environment.ts';
import { particlePipeline } from './backend/webgpu/particlePass.ts';
import { Renderer } from './backend/webgl2/renderer.ts';
import type { ParticleBatchOptions, ParticleBlend } from './particleBatch.ts';
import { resolveParticleCover } from './particleCover.ts';
import type { ParticleMaterial } from './particleMaterial.ts';
import { ParticlePool } from './particlePool.ts';
import { resolveRenderQuality } from './renderQuality.ts';
import { recordingGl } from './rendererHarness.ts';
import { SCENE_ALPHA_COVERS } from './sceneCoverage.ts';
import { PARTICLE_GLSL } from './shaders/particles.ts';
import { PARTICLE_BINDINGS } from './shaders/generated/particle.wgsl.ts';

const MATERIALS: readonly ParticleMaterial[] = ['smoke', 'spark', 'mote', 'sprite'];

function coverOf(options: Partial<ParticleBatchOptions>): number[] {
  return [
    ...resolveParticleCover({ material: 'mote', blend: 'premultiplied', ...options }, [9, 9, 9, 9]),
  ];
}

test('A BATCH THAT ASKS FOR NOTHING IS HANDED EXACTLY ONE, so the two older blends keep their arithmetic', () => {
  /* The share, how far it goes over a life, and two switches off: `x * (1 + 0 * age)` is `x` to the bit. */
  expect(coverOf({ blend: 'alpha' })).toEqual([1, 0, 0, 0]);
  expect(coverOf({ blend: 'additive' })).toEqual([1, 0, 0, 0]);
  /* And neither reads a cover it was given, nor how an image was saved. */
  expect(coverOf({ blend: 'alpha', cover: 0.25, premultipliedImage: true })).toEqual([1, 0, 0, 0]);
});

test('A COVER IS A SHARE, OR ONE AT BIRTH AND ONE AT DEATH, held to nothing and all of it', () => {
  expect(coverOf({})).toEqual([1, 0, 1, 0]);
  expect(coverOf({ cover: 0.25 })).toEqual([0.25, 0, 1, 0]);
  expect(coverOf({ cover: [0.25, 1] })).toEqual([0.25, 0.75, 1, 0]);
  expect(coverOf({ cover: [1, 0.5] })).toEqual([1, -0.5, 1, 0]);
  expect(coverOf({ cover: [-2, 7] })).toEqual([0, 1, 1, 0]);
  expect(coverOf({ cover: Number.NaN })).toEqual([1, 0, 1, 0]);
  expect(coverOf({ premultipliedImage: true })).toEqual([1, 0, 1, 1]);
});

test('EVERY PARTICLE MATERIAL READS THE COVER, on both backends', () => {
  for (const material of MATERIALS) {
    expect(PARTICLE_GLSL[material].fragmentSource, material).toContain('uniform vec4 uCover;');
  }
  for (const stage of [
    PARTICLE_BINDINGS.PARTICLE_SMOKE_FRAG,
    PARTICLE_BINDINGS.PARTICLE_SPARK_FRAG,
    PARTICLE_BINDINGS.PARTICLE_MOTE_FRAG,
    PARTICLE_BINDINGS.PARTICLE_SPRITE_FRAG,
  ]) {
    expect(stage.fields.uCover.size).toBe(16);
  }
});

/** The blend one particle pipeline is made with, taken off the descriptor its cache is handed. */
function pipelineBlend(blend: ParticleBlend): GPUBlendState | undefined {
  let made: GPURenderPipelineDescriptor | null = null;
  const cache = {
    format: 'rgba8unorm',
    sampleCount: 1,
    get: (_key: string, build: () => GPURenderPipelineDescriptor) => {
      made = build();
      return {};
    },
  };
  const device = { createPipelineLayout: () => ({}), createShaderModule: () => ({}) };
  particlePipeline(cache as never, device as never, {} as never, 'mote', blend);
  const [target] = [...((made as GPURenderPipelineDescriptor | null)?.fragment?.targets ?? [])];
  return target?.blend;
}

/** And the one WebGL2 draws with: the four factors of its last `blendFuncSeparate` before the draw. */
function glBlend(blend: ParticleBlend): { factors: unknown[]; cover: number[]; names: Glnames } {
  const { canvas, calls } = recordingGl({ uniforms: ['uCover'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const batch = renderer.createParticles(1, { material: 'mote', blend, cover: [0.25, 1] });
  const pool = new ParticlePool({
    capacity: 1,
    lifeSec: 1,
    sizeStart: 1,
    sizeEnd: 1,
    colorStart: [1, 1, 1],
    colorEnd: [1, 1, 1],
    gravity: 0,
    drag: 0,
    rise: 0,
  });
  pool.emit(0, 0, 0, 0, 0, 0, 1);
  pool.update(0);
  renderer.beginFrame([0, 0, 0]);
  const from = calls.length;
  renderer.drawParticles(batch, pool.particles, new Camera(), createEnvironment(), 0);
  const drawn = calls.slice(from);
  const at = drawn.findIndex((call) => call.name === 'drawElementsInstanced');
  const before = drawn.slice(0, at);
  const cover = before.find((c) => (c.args[0] as { name?: string } | null)?.name === 'uCover');
  return {
    factors: before.filter((call) => call.name === 'blendFuncSeparate').at(-1)?.args ?? [],
    cover: [...((cover?.args[1] as Float32Array | undefined) ?? [])],
    names: gl,
  };
}
type Glnames = Pick<
  WebGL2RenderingContext,
  'ONE' | 'ZERO' | 'SRC_ALPHA' | 'ONE_MINUS_SRC_ALPHA' | 'BLEND'
>;

test('PREMULTIPLIED ADDS THE COLOUR AS IT IS AND LETS THE ALPHA ALONE HIDE, alike on both backends', () => {
  expect(pipelineBlend('premultiplied')).toEqual({
    color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    alpha: SCENE_ALPHA_COVERS,
  });
  const { factors, cover, names } = glBlend('premultiplied');
  expect(factors).toEqual([
    names.ONE,
    names.ONE_MINUS_SRC_ALPHA,
    names.ZERO,
    names.ONE_MINUS_SRC_ALPHA,
  ]);
  expect(cover).toEqual([0.25, 0.75, 1, 0]);
});

test('AND THE OTHER TWO BLEND AS THEY DID', () => {
  expect(pipelineBlend('alpha')?.color.srcFactor).toBe('src-alpha');
  expect(pipelineBlend('alpha')?.color.dstFactor).toBe('one-minus-src-alpha');
  expect(pipelineBlend('additive')?.color.dstFactor).toBe('one');
  const { factors, names, cover } = glBlend('alpha');
  expect(factors.slice(0, 2)).toEqual([names.SRC_ALPHA, names.ONE_MINUS_SRC_ALPHA]);
  expect(cover).toEqual([1, 0, 0, 0]);
});
