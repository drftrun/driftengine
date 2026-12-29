/** What a renderer compiled after its loading screen went, and for whom. */
import { describe, expect, it } from 'vitest';
import {
  CompiledSince,
  KEPT,
  askedOn,
  hearContext,
  hearDevice,
  listenCompiled,
  nameProgram,
  onBehalfOf,
  tellCompiled,
} from './compiledSince.ts';

describe('the shaders compiled since a game was ready', () => {
  it('ARE NAMED WITH WHO ASKED AND WHEN, and whether the picture waited', () => {
    const device = {};
    const since = new CompiledSince((mesh) => (mesh as { label: string }).label);
    listenCompiled(device, since);
    tellCompiled(device, 'line.additive', true);
    since.endFrame();
    since.endFrame();
    since.asking = { label: 'teeth' };
    tellCompiled(device, 'flat:s1', false);
    since.asking = null;
    expect(since.list()).toEqual([
      { shader: 'line.additive', mesh: null, frame: 0, isWaitedFor: true },
      { shader: 'flat:s1', mesh: 'teeth', frame: 2, isWaitedFor: false },
    ]);
  });

  it('BEGIN ANEW WITH EVERY ready, and count its frames from there', () => {
    const device = {};
    const since = new CompiledSince(() => undefined);
    listenCompiled(device, since);
    tellCompiled(device, 'sky', true);
    since.endFrame();
    const before = since.list();
    since.begin();
    expect(since.list()).toEqual([]);
    expect(before).toHaveLength(1);
    tellCompiled(device, 'text', true);
    expect(since.list()[0]?.frame).toBe(0);
  });

  it('names one asked for in a draw and begun later by who drew it', () => {
    const device = {};
    const since = new CompiledSince((mesh) => (mesh as { label: string }).label);
    listenCompiled(device, since);
    since.asking = { label: 'coat' };
    const mesh = askedOn(device);
    since.asking = null;
    const made = onBehalfOf(device, mesh, () => {
      tellCompiled(device, 'flat:s0|lean', false);
      return 7;
    });
    tellCompiled(device, 'sky', true);
    expect(made).toBe(7);
    expect(since.list().map((one) => one.mesh)).toEqual(['coat', null]);
  });

  it('is nothing to a device nobody listens to, and keeps no more than so many', () => {
    expect(() => tellCompiled({}, 'line', true)).not.toThrow();
    const device = {};
    const since = new CompiledSince(() => undefined);
    listenCompiled(device, since);
    for (let k = 0; k < KEPT + 5; k += 1) tellCompiled(device, `one ${k}`, true);
    expect(since.list()).toHaveLength(KEPT);
    expect(since.list()[0]?.shader).toBe('one 0');
  });

  it('ARE HEARD AT THE DEVICE ITSELF, whoever compiles there, and the device still makes them', () => {
    const made: string[] = [];
    const make = (kind: string) =>
      function (this: unknown, { label }: { label?: string }) {
        expect(this).toBe(device);
        made.push(`${kind} ${label}`);
        return kind;
      };
    const device = {
      createRenderPipeline: make('render'),
      createRenderPipelineAsync: make('render beside'),
      createComputePipeline: make('compute'),
      createComputePipelineAsync: make('compute beside'),
    } as unknown as GPUDevice;
    const since = new CompiledSince(() => undefined);
    hearDevice(device);
    listenCompiled(device, since);
    expect(device.createRenderPipeline({ label: 'a' } as GPURenderPipelineDescriptor)).toBe(
      'render',
    );
    void device.createRenderPipelineAsync({ label: 'b' } as GPURenderPipelineDescriptor);
    device.createComputePipeline({} as GPUComputePipelineDescriptor);
    void device.createComputePipelineAsync({ label: 'd' } as GPUComputePipelineDescriptor);
    expect(made).toEqual(['render a', 'render beside b', 'compute undefined', 'compute beside d']);
    expect(since.list().map((one) => [one.shader, one.isWaitedFor])).toEqual([
      ['a', true],
      ['b', false],
      ['one with no label', true],
      ['d', false],
    ]);
  });

  it('and a device without the two that compile beside the frames is left without them', () => {
    const device = {
      createRenderPipeline: () => ({}),
      createComputePipeline: () => ({}),
    } as unknown as GPUDevice;
    hearDevice(device);
    expect('createRenderPipelineAsync' in device).toBe(false);
    expect('createComputePipelineAsync' in device).toBe(false);
  });

  it('and at a context, by the name a program was given', () => {
    const linked: object[] = [];
    const gl = {
      linkProgram: (program: object) => linked.push(program),
    } as unknown as WebGL2RenderingContext;
    const since = new CompiledSince(() => undefined);
    hearContext(gl);
    listenCompiled(gl, since);
    const [lines, own] = [{}, {}];
    nameProgram(lines, 'lines', false);
    gl.linkProgram(lines);
    gl.linkProgram(own);
    expect(linked).toEqual([lines, own]);
    expect(since.list().map((one) => [one.shader, one.isWaitedFor])).toEqual([
      ['lines', false],
      ['one with no label', true],
    ]);
  });
});
