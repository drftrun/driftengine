import { expect, test } from 'vitest';
import { uniformLocations, compileProgram, startProgram } from './shader.ts';
import { depthRuns } from './depthConvention.ts';
import { depthToClipFor } from './lightVolumeDraw.ts';
import { AO_FRAG } from './shaders/ambientOcclusion.ts';
import { flatVert } from './shaders/flat/index.ts';
import { FULLSCREEN_VERT } from './shaders/fullscreen.ts';
import { skinEight } from './shaders/skinning.ts';

/**
 * The uniform map, and the one thing about it that can fail in silence.
 *
 * No GL here — a fake context is enough, because what is being tested is a naming
 * decision rather than a rendering. WebGL reports an array uniform as `uThing[0]`, and a
 * caller that asks for `uThing` gets `undefined`; passing that to `uniformNfv` is a no-op
 * with no error, no warning and no console output. The uniform never receives its data and
 * the feature that depended on it simply does not happen.
 *
 * That is exactly how the foliage's trample field shipped uploading into nothing: 523
 * tests green, zero console errors, and grass that did not move. It was found by
 * playing, twice — never by the suite.
 */
function fakeGl(names: readonly string[]): WebGL2RenderingContext {
  const locations = new Map<string, WebGLUniformLocation>();
  for (const name of names) locations.set(name, { name } as unknown as WebGLUniformLocation);
  return {
    ACTIVE_UNIFORMS: 0x8b86,
    getProgramParameter: () => names.length,
    getActiveUniform: (_program: unknown, index: number) => ({ name: names[index] }),
    getUniformLocation: (_program: unknown, name: string) => locations.get(name) ?? null,
  } as unknown as WebGL2RenderingContext;
}

test('an array uniform can be reached by its bare name', () => {
  const u = uniformLocations(fakeGl(['uTrample[0]', 'uViewProj']), {} as WebGLProgram);

  // Both spellings, so neither is wrong: the caller should not have to know that WebGL
  // renames arrays.
  expect(u['uTrample[0]'], 'the reported name').toBeDefined();
  expect(u['uTrample'], 'the bare name — this is the one that was missing').toBeDefined();
  expect(u['uTrample']).toBe(u['uTrample[0]']);

  // And a plain uniform is untouched by any of it.
  expect(u['uViewProj']).toBeDefined();
  expect(u['uViewProj[0]']).toBeUndefined();
});

test('a real element never loses to an alias', () => {
  /*
   * If a shader somehow declared both `uThing` and `uThing[0]`, the exact match has to
   * win — an alias that overwrote a genuine uniform would be a worse bug than the one it
   * was added to prevent.
   */
  const u = uniformLocations(fakeGl(['uThing[0]', 'uThing']), {} as WebGLProgram);
  expect((u['uThing'] as unknown as { name: string }).name).toBe('uThing');
});

test('nothing is invented for a program with no uniforms', () => {
  expect(Object.keys(uniformLocations(fakeGl([]), {} as WebGLProgram))).toEqual([]);
});

/** A context that compiles everything and keeps each source it was given. */
function recordingSources(sources: string[]): WebGL2RenderingContext {
  return {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    createShader: () => ({}),
    shaderSource: (_: unknown, source: string) => sources.push(source),
    compileShader: () => undefined,
    getShaderParameter: () => true,
    createProgram: () => ({}),
    attachShader: () => undefined,
    linkProgram: () => undefined,
    deleteShader: () => undefined,
    getProgramParameter: () => true,
  } as unknown as WebGL2RenderingContext;
}

/* A phone's driver counts what a program declares, read or not: see `shaders/attributeCount.test.ts`. */
test('A MESH OF FOUR INFLUENCES IS NOT ASKED FOR EIGHT, by either way a program is compiled', () => {
  const sources: string[] = [];
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    createShader: (type: number) => ({ type }),
    shaderSource: (shader: { type: number }, source: string) => {
      if (shader.type === 1) sources.push(source);
    },
    compileShader: () => undefined,
    getShaderParameter: () => true,
    createProgram: () => ({}),
    attachShader: () => undefined,
    linkProgram: () => undefined,
    deleteShader: () => undefined,
    getProgramParameter: () => true,
  } as unknown as WebGL2RenderingContext;
  const four = flatVert({ skinned: true, morphed: true, instanced: false });
  compileProgram(gl, four, '', 'four');
  startProgram(gl, four, '', 'four');
  compileProgram(gl, skinEight(four), '', 'eight');
  expect(sources.map((one) => /location = 1[45]\) in/.test(one))).toEqual([false, false, true]);
  expect(sources[0]).toContain('const vec4 aWeights2 = vec4(0.0);');
});

/**
 * **A context that could not turn its depth round reads it the way it runs.** Every pass that asks how far something is had the
 * reversed expression compiled in, so on a phone without `EXT_clip_control` near was far: occlusion shaded whole surfaces, a
 * beam of light was cut off before it began, and haze and soft edges were measured to nowhere.
 */
test('WHAT READS THE DEPTH READS IT AS IT RUNS IN THIS CONTEXT, and as it was written in every other', () => {
  const compiled = (reversed: boolean): string => {
    const sources: string[] = [];
    const gl = recordingSources(sources);
    depthRuns(gl, reversed);
    compileProgram(gl, FULLSCREEN_VERT, AO_FRAG, 'ao');
    return sources[1] as string;
  };
  expect(compiled(true)).toBe(AO_FRAG);
  const other = compiled(false);
  expect(AO_FRAG).toContain('(1.0 - depth * 2.0)');
  expect(other).toContain('(depth * 2.0 - 1.0)');
  expect(other).toContain('if ((depth >= 1.0))');
  expect(other).toContain('if ((sampled >= 1.0)) continue;');
  for (const back of ['1.0 - depth * 2.0', 'depth <= 0.0', 'sampled <= 0.0'])
    expect(other).not.toContain(back);
});

test('and the matrix a stored depth is taken to the world through is that context’s as well', () => {
  /* A place at the near plane and one at the far, as each kind of buffer stores them, are OpenGL's -1 and 1. */
  const carried = (reversed: boolean, stored: number): number => {
    const gl = recordingSources([]);
    depthRuns(gl, reversed);
    const m = depthToClipFor(gl);
    return (m[10] as number) * stored + (m[14] as number);
  };
  expect([carried(true, 1), carried(true, 0)]).toEqual([-1, 1]);
  expect([carried(false, 0), carried(false, 1)]).toEqual([-1, 1]);
});
