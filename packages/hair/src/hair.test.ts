import { createEnvironment } from '@driftengine/core';
import type { PassContext, PassDevice, PrepareContext } from '@driftengine/core';
import { mat4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';

import { hanging } from './fixture.ts';
import { Hair, hairRefusal } from './hair.ts';

const HEAD = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const EYE = {
  view: mat4.lookAt(mat4.create(), [0, 0, 1], [0, 0, 0], [0, 1, 0]),
  projection: mat4.perspective(mat4.create(), 0.6, 1.5, 0.1, 100),
  position: [0, 0, 1],
};

/** A device that makes nothing and remembers what it was asked. */
function device(most = 1 << 27): {
  on: PassDevice;
  steps: string[];
  destroyed: string[];
  fail: string[];
  /** What was written since it was last emptied: into which, and how many bytes. */
  written: [string, number][];
} {
  const steps: string[] = [];
  const destroyed: string[] = [];
  const fail: string[] = [];
  const written: [string, number][] = [];
  const thing = (label: string): { label: string; destroy(): void; createView(): object } => ({
    label,
    destroy: () => destroyed.push(label),
    createView: () => ({ label }),
  });
  const made = (d: { label?: string }): object => ({
    label: d.label ?? '',
    getBindGroupLayout: () => ({}),
  });
  const gpu = {
    limits: { maxStorageBufferBindingSize: most, maxBufferSize: most },
    queue: {
      writeBuffer: (to: { label: string }, _: number, data: ArrayBufferView | ArrayBuffer) =>
        written.push([to.label, data.byteLength]),
    },
    createBuffer: (d: { label: string }) => thing(d.label),
    createTexture: (d: { label: string }) => thing(d.label),
    createSampler: () => ({}),
    createShaderModule: () => ({}),
    createBindGroup: () => ({}),
    createComputePipeline: made,
    createRenderPipelineAsync: (d: { label: string }) => Promise.resolve(made(d)),
  };
  return {
    steps,
    destroyed,
    fail,
    written,
    on: {
      backend: 'webgpu',
      device: gpu as unknown as GPUDevice,
      format: 'rgba16float',
      depthFormat: 'depth24plus',
      samples: 4,
      reconstruction: false,
      clipCorrection: HEAD,
      depthCorrection: HEAD,
    },
  };
}
/** What a frame has it do before it, by name. */
function before(hair: Hair): string[] {
  const steps: string[] = [];
  let set = '';
  const encoder = {
    beginComputePass: () => ({
      setPipeline: (one: { label: string }) => (set = one.label),
      setBindGroup: () => undefined,
      dispatchWorkgroups: () => steps.push(set.replace('hair ', '')),
      end: () => undefined,
    }),
  };
  hair.pass.prepare?.({
    backend: 'webgpu',
    encoder: encoder as unknown as GPUCommandEncoder,
    environment: null,
    distanceField: null,
    jitter: new Float32Array(2),
    sceneDepth: null,
    sceneColor: null,
  } as PrepareContext);
  return steps;
}
function drawn(hair: Hair, samples = 4): number[] {
  const all: number[] = [];
  hair.pass.draw({
    backend: 'webgpu',
    outputTransform: 0,
    outputExposure: 1,
    format: 'rgba16float',
    depthFormat: 'depth24plus',
    samples,
    jitter: new Float32Array(2),
    pass: {
      setPipeline: () => undefined,
      setBindGroup: () => undefined,
      draw: (corners: number, hairs: number) => all.push(corners, hairs),
    } as unknown as GPURenderPassEncoder,
  } as PassContext);
  return all;
}

describe('a head of hair', () => {
  it('DOES ONLY WHAT HAS TO BE DONE AGAIN: grown and measured where it moved, lit where the light turned, shaded always', async () => {
    const hair = new Hair(hanging(4), { hairs: 400 });
    const env = createEnvironment();
    hair.pass.init?.(device().on);
    await hair.ready;
    const frame = (head: Float32Array): string[] => {
      hair.move(head, 1 / 60);
      hair.see(EYE, env, 1000);
      return before(hair);
    };
    expect(frame(HEAD)).toEqual([
      'grow',
      'clear',
      'count',
      'even',
      'light',
      'unveil',
      'nearest',
      'veil',
      'shade',
    ]);
    expect(frame(HEAD)).toEqual(['unveil', 'nearest', 'veil', 'shade']);
    env.directionalDir = [1, 0, 0];
    expect(frame(HEAD)).toEqual(['light', 'unveil', 'nearest', 'veil', 'shade']);
    const aside = HEAD.slice();
    aside[12] = 0.05;
    expect(frame(aside)).toEqual([
      'grow',
      'clear',
      'count',
      'even',
      'light',
      'unveil',
      'nearest',
      'veil',
      'shade',
    ]);
    /* A ribbon of so many places, two corners each, and as many as are shown. */
    expect(drawn(hair)).toEqual([Math.round(0.3 / 0.02 + 1) * 2, hair.drawn]);
  });

  it('SENDS HOW FAR ITS GUIDES HAVE GONE AND NOT WHERE EVERY LOCK IS, where the rest go after guides', async () => {
    const locks = hanging(200);
    const whole = (locks.line.length / 3) * 32;
    const one = device();
    const hair = new Hair(locks, { hairs: 400, motion: { guides: 10 } });
    hair.pass.init?.(one.on);
    await hair.ready;
    expect(one.written.filter(([to]) => to === 'hair locks')).toEqual([['hair locks', whole]]);
    const frame = (x: number): string[] => {
      const head = HEAD.slice();
      head[12] = x;
      hair.move(head, 1 / 60);
      hair.see(EYE, createEnvironment(), 1000);
      one.written.length = 0;
      return before(hair);
    };
    frame(0);
    expect(frame(0.05).slice(0, 2), 'the locks first, and then the hairs of them').toEqual([
      'follow',
      'grow',
    ]);
    const sent = one.written.filter(([to]) => to !== 'hair frame' && to !== 'hair lamps');
    expect(sent).toEqual([['hair gone', whole / 20]]);
    for (let i = 0; i < 400; i += 1) frame(0.05);
    expect(frame(0.05), 'and hangs still').not.toContain('follow');
  });

  it('TAKES A MOTION THAT KNOWS NOTHING OF GUIDES: what a game put in its place for 4.29 still says where every lock is', async () => {
    const locks = hanging(20);
    const one = device();
    const hair = new Hair(locks, { hairs: 400 });
    /* All that was asked of one before the card added up what goes after guides. */
    const own = {
      line: locks.line.slice(),
      out: locks.out.slice(),
      hasMoved: true,
      step: () => undefined,
      reset: () => undefined,
    };
    (hair as unknown as { motion: typeof own }).motion = own;
    hair.pass.init?.(one.on);
    await hair.ready;
    hair.move(HEAD, 1 / 60);
    hair.see(EYE, createEnvironment(), 1000);
    expect(before(hair)[0]).toBe('grow');
    expect(one.written.filter(([to]) => to === 'hair locks')).toEqual([
      ['hair locks', (locks.line.length / 3) * 32],
    ]);
  });

  it('IS NOT DRAWN BEFORE IT IS READY, nor where nobody has said who looks', async () => {
    const hair = new Hair(hanging(4), { hairs: 400 });
    hair.pass.init?.(device().on);
    hair.move(HEAD, 1 / 60);
    expect([before(hair), drawn(hair)]).toEqual([[], []]);
    await hair.ready;
    expect([before(hair), drawn(hair)]).toEqual([[], []]);
    hair.see(EYE, createEnvironment(), 1000);
    expect(before(hair)).not.toEqual([]);
    expect(drawn(hair)).toHaveLength(2);
    /* On the canvas and not in the scene, at another count of samples: a pipeline of its own, and one frame without it while that is made. */
    expect(drawn(hair, 1)).toEqual([]);
    await Promise.resolve();
    await Promise.resolve();
    expect(drawn(hair, 1)).toHaveLength(2);
  });

  it('draws fewer as it is farther, and grows those it had left out when it comes back', async () => {
    const hair = new Hair(hanging(4), { hairs: 4000 });
    hair.pass.init?.(device().on);
    await hair.ready;
    const from = (far: number): string[] => {
      hair.move(HEAD, 1 / 60);
      hair.see({ ...EYE, position: [0, 0, far] }, createEnvironment(), 1000);
      return before(hair);
    };
    from(1);
    const near = hair.drawn;
    expect(from(20)).toEqual(['unveil', 'nearest', 'veil', 'shade']);
    expect(hair.drawn).toBeLessThan(near / 5);
    expect(from(1)[0]).toBe('grow');
    hair.most = 0.25;
    from(1);
    expect(hair.drawn).toBe(1000);
  });

  it('REFUSES WHAT CANNOT DRAW IT, in words that say what to do', () => {
    const hair = new Hair(hanging(2), { hairs: 100 });
    expect(hairRefusal('webgpu')).toBeNull();
    expect(hairRefusal('webgl2')).toMatch(/WebGPU alone.*Keep the cards/);
    expect(() => hair.pass.init?.({ backend: 'webgl2' } as PassDevice)).toThrow(/Keep the cards/);
    expect(() => new Hair(hanging(2), { hairs: 5000 }).pass.init?.(device(1000).on)).toThrow(
      /Ask for fewer/,
    );
  });

  it('gives back all it made', async () => {
    const one = device();
    const hair = new Hair(hanging(2), { hairs: 100 });
    hair.pass.init?.(one.on);
    await hair.ready;
    hair.pass.dispose?.(one.on);
    expect(one.destroyed).toHaveLength(9 + 4 + 1);
    hair.see(EYE, createEnvironment(), 1000);
    expect([before(hair), drawn(hair)]).toEqual([[], []]);
  });
});
