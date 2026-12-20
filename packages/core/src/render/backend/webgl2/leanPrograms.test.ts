import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';

import { Camera } from '../../camera.ts';
import { createEnvironment } from '../../environment.ts';
import { resolveRenderQuality } from '../../renderQuality.ts';
import { recordingGl } from '../../rendererHarness.ts';
import type { SurfaceMaterial } from '../../surfaceTexture.ts';
import { LEAN_AFTER_FRAMES, LeanPrograms } from './leanPrograms.ts';
import { Renderer } from './renderer.ts';

/** A context whose programs are compiled when the test says, or which cannot say, with `query` null. */
function compiling(query: { readonly COMPLETION_STATUS_KHR: number } | null) {
  const state = { done: false, links: true, asked: 0, linked: 0 };
  const LINK_STATUS = 1;
  const gl = {
    VERTEX_SHADER: 2,
    FRAGMENT_SHADER: 3,
    COMPILE_STATUS: 4,
    LINK_STATUS,
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    createProgram: () => ({}),
    attachShader: () => {},
    linkProgram: () => {
      state.linked += 1;
    },
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getProgramInfoLog: () => 'no room',
    deleteShader: () => {},
    deleteProgram: () => {},
    getProgramParameter: (_program: unknown, name: number) => {
      if (name === LINK_STATUS) {
        state.asked += 1;
        return state.links;
      }
      return state.done;
    },
  } as unknown as WebGL2RenderingContext;
  const leans = new LeanPrograms(gl, query, 60, () => ({}));
  const frames = (count: number): void => {
    for (let i = 0; i < count; i++) leans.countFrame();
  };
  const take = () => leans.take('plain', () => ({ vertex: 'v', fragment: 'f' }));
  return { leans, state, frames, take };
}

const QUERY = { COMPLETION_STATUS_KHR: 9 };

test('A LEAN PROGRAM IS NEVER WAITED FOR, and a first frame pays for none', () => {
  const { state, frames, take } = compiling(QUERY);
  expect(take()).toBeNull();
  expect(state.linked, 'while the game starts').toBe(0);
  frames(LEAN_AFTER_FRAMES);
  expect(take()).toBeNull();
  expect(state.linked).toBe(1);
  expect(take(), 'under way').toBeNull();
  expect(state.asked, 'its link was not asked after, which is the wait').toBe(0);
  state.done = true;
  expect(take()).not.toBeNull();
});

test('a context that cannot say when it is ready is given frames to finish on its own', () => {
  const { state, frames, take } = compiling(null);
  frames(LEAN_AFTER_FRAMES);
  take();
  frames(60);
  expect(take()).toBeNull();
  expect(state.asked).toBe(0);
  frames(1);
  expect(take()).not.toBeNull();
});

test('one a driver refuses is asked for once, and the whole program goes on drawing', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { leans, state, frames, take } = compiling(QUERY);
  frames(LEAN_AFTER_FRAMES);
  take();
  state.done = true;
  state.links = false;
  expect(take()).toBeNull();
  expect(take()).toBeNull();
  expect(state.linked).toBe(1);
  expect(warn).toHaveBeenCalledTimes(1);
  /* And what it was cut from has changed: worth asking again. */
  leans.drop();
  state.links = true;
  take();
  expect(take()).not.toBeNull();
  warn.mockRestore();
});

/*
 * Every other lit program is written by each setter as it is called. A lean one is told at its next draw,
 * from a list, and a setter missing from the list is a dial that works until the program lands, half a
 * second into the game, and then does nothing.
 */
test('EVERY DIAL A SETTER WRITES REACHES A LEAN PROGRAM, or keeps the draw off it', () => {
  const source = readFileSync(new URL('./renderer.ts', import.meta.url), 'utf8');
  const written = [...source.matchAll(/this\.writeFlat(?:Float|Vector|Int)\('(\w+)'/g)].map(
    ([, name]) => name as string,
  );
  expect(written.length, 'the setters were found').toBeGreaterThan(6);
  const start = source.indexOf('private leanProgram(');
  const told = source.slice(start, source.indexOf('\n  }\n', start));
  /* A surface wearing one of these takes the whole program: `overlaid`, `reliefed`, and a material with
     a mirror, which an overlay laid on it or taken off it turns off and on (`MATERIAL_SWITCHES`). */
  const keepsOff = new Set(['uOverlay', 'uTextureRelief', 'uMirror']);
  expect(written.filter((name) => !keepsOff.has(name) && !told.includes(`'${name}'`))).toEqual([]);
});

/*
 * A draw is held back to be gathered with those like it, and made when the next material is set. A loader
 * rewrites one material object for every part, so by then the object says what the next part wears: read at
 * the draw, a whole hall wore its neighbour's stone, on this backend alone, and no demo has a second
 * textured part to show it on.
 */
test('A LEAN DRAW WEARS THE MATERIAL IT WAS SET, whatever its caller has made of the object since', () => {
  const { canvas, calls } = recordingGl({
    extensions: ['EXT_color_buffer_float', 'KHR_parallel_shader_compile'],
    uniforms: ['uOrmScale', 'uModel'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = renderer.createMesh({
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    indices: new Uint32Array([0, 1, 2]),
  });
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const material: { -readonly [K in keyof SurfaceMaterial]: SurfaceMaterial[K] } = {};
  const model = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const worn = [0.25, 0.5, 0.75];
  for (let frame = 0; frame < 40; frame++) {
    calls.length = 0;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    for (const roughness of worn) {
      material.roughnessScale = roughness;
      renderer.setMaterial(material);
      renderer.drawMesh(mesh, model);
    }
    renderer.endFrame();
  }

  /* The last frame's draws: the program each was made with, and what that program was last told. */
  const told = new Map<unknown, number>();
  const drawn: { program: unknown; roughness: number | undefined }[] = [];
  let program: unknown = null;
  for (const { name, args } of calls) {
    if (name === 'useProgram') program = args[0];
    if (name === 'uniform3f' && (args[0] as { name?: string } | null)?.name === 'uOrmScale') {
      told.set(program, args[2] as number);
    }
    if (name === 'drawElements') drawn.push({ program, roughness: told.get(program) });
  }
  const lit = drawn.filter(({ roughness }) => roughness !== undefined);
  expect(lit.map(({ roughness }) => roughness)).toEqual(worn);
  const leans = (renderer as unknown as { leans: LeanPrograms }).leans;
  expect(
    [...leans.all()].map((lean) => lean.program),
    'and drawn lean',
  ).toContain(lit[0]?.program);
});

test('A FRAME OF BARE LAMPS IS DRAWN WITHOUT THE CODE FOR A SPOT OR A SHADOW, and only such a frame', () => {
  const keysOf = (pointShadows: boolean, lamps: number, leanShaders = true): string[] => {
    const { canvas } = recordingGl({
      extensions: ['EXT_color_buffer_float', 'KHR_parallel_shader_compile'],
    });
    const renderer = new Renderer(canvas, resolveRenderQuality({ pointShadows, leanShaders }));
    const mesh = renderer.createMesh({
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      colors: new Float32Array(9).fill(1),
      emissive: new Float32Array(3),
      indices: new Uint32Array([0, 1, 2]),
    });
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    const env = createEnvironment({ lightCount: lamps });
    const leans = (renderer as unknown as { leans: LeanPrograms }).leans;
    const take = vi.spyOn(leans, 'take');
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(mesh, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    renderer.endFrame();
    /* What the key ends in is what the mesh lacks: `absentVaryings.test.ts`. */
    return take.mock.calls.map(([key]) => key.replace(/\|\d+$/, ''));
  };
  expect(keysOf(false, 0)).toEqual(['plain|plain|dark']);
  expect(keysOf(false, 1)).toEqual(['plain|plain|bare']);
  expect(keysOf(true, 1), 'a lamp with a map to cast into').toEqual(['plain|plain']);
  expect(keysOf(false, 0, false), 'and none is asked for where the profile wants none').toEqual([]);
});

/*
 * One lean program draws every mesh that lacks what it was cut without, and each has a colour of its own:
 * set once and left, a red wall after a white one is white.
 */
test('TWO MESHES OF ONE COLOUR EACH ARE EACH DRAWN IN THEIR OWN, through one lean program', () => {
  const { canvas, calls } = recordingGl({
    extensions: ['EXT_color_buffer_float', 'KHR_parallel_shader_compile'],
    uniforms: ['vColor', 'vEmissive', 'uModel'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const of = (red: number, glow: number) =>
    renderer.createMesh({
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      colors: new Float32Array([red, 0.5, 0.25, red, 0.5, 0.25, red, 0.5, 0.25]),
      emissive: new Float32Array(3).fill(glow),
      indices: new Uint32Array([0, 1, 2]),
    });
  const meshes = [of(1, 0), of(0.125, 2)];
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const model = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  for (let frame = 0; frame < 40; frame++) {
    calls.length = 0;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    for (const mesh of meshes) renderer.drawMesh(mesh, model);
    renderer.endFrame();
  }
  let color: number[] = [];
  let glow = Number.NaN;
  const drawn: [number[], number][] = [];
  for (const { name, args } of calls) {
    const at = (args[0] as { name?: string } | null)?.name;
    if (name === 'uniform3fv' && at === 'vColor')
      color = [...(args[1] as Float32Array)].slice(0, 3);
    if (name === 'uniform1f' && at === 'vEmissive') glow = args[1] as number;
    if (name === 'drawElements') drawn.push([color, glow]);
  }
  expect(drawn.filter(([, shared]) => !Number.isNaN(shared))).toEqual([
    [[1, 0.5, 0.25], 0],
    [[0.125, 0.5, 0.25], 2],
  ]);
});
