import { readFileSync } from 'node:fs';
import { describe, expect, test, vi } from 'vitest';

import { Camera } from '../../camera.ts';
import { createEnvironment } from '../../environment.ts';
import { createMeshInstances } from '../../instances.ts';
import { resolveRenderQuality } from '../../renderQuality.ts';
import { recordingGl } from '../../rendererHarness.ts';
import { eyeModel, lightmapModel, skinModel } from '../../surfaceModel.ts';
import type { SurfaceMaterial } from '../../surfaceTexture.ts';
import { LEAN_AFTER_FRAMES, leanProgramKey, LeanPrograms, type LeanAsk } from './leanPrograms.ts';
import { leanDraw, PART, type FrameLamps } from '../../shaders/flat/switches.ts';
import { Renderer, type TranslucentMeshOptions } from './renderer.ts';

const PLAIN = leanDraw(0, 'all');
const askFor = (shape: string, more: Partial<LeanAsk> = {}): LeanAsk => ({
  shape,
  lean: PLAIN,
  lacks: 0,
  lacksTinted: 0,
  sources: () => ({ vertex: 'v', fragment: 'f' }),
  isLong: () => false,
  ...more,
});

const sourcesOf = ([, , asks]: Parameters<LeanPrograms['take']>) => {
  const { sources, lean, lacks } = asks();
  return sources(lean, lacks);
};

/** A context whose programs are compiled when the test says, or which cannot say, with `query` null. */
function compiling(
  query: { readonly COMPLETION_STATUS_KHR: number } | null,
  lamps: ReadonlySet<FrameLamps> = new Set(),
  shown: ReadonlySet<FrameLamps> = new Set(),
) {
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
  const leans = new LeanPrograms(gl, query, 60, () => ({}), lamps, shown);
  const frames = (count: number): void => {
    for (let i = 0; i < count; i++) leans.countFrame();
  };
  const take = (shape = 'plain') =>
    leans.take(leanProgramKey(shape, 0, PLAIN), false, () => askFor(shape));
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
 * Only the plain program is written as a setter is called. Every other is told at its next draw, from one list, and a dial
 * missing from the list is one that works on the plainest mesh in the game and on nothing else.
 */
test('EVERY DIAL A SETTER WRITES REACHES A PROGRAM AT ITS NEXT DRAW', () => {
  const source = readFileSync(new URL('./renderer.ts', import.meta.url), 'utf8');
  const namesIn = (call: RegExp): string[] =>
    [...source.matchAll(call)].map(([, name]) => name as string);
  const bodyOf = (name: string): string => {
    const start = source.indexOf(`private ${name}(`);
    expect(start, name).toBeGreaterThan(0);
    return source.slice(start, source.indexOf('\n  }\n', start));
  };
  /* Two lists, told apart by what each announces: a dial of one written in the other's reaches nobody. */
  const dials = namesIn(/this\.writeFlat(?:Float|Vector|Int)\('([\w[\]]+)'/g);
  expect(dials.length, 'the setters were found').toBeGreaterThan(6);
  expect(dials.filter((name) => !bodyOf('writeDials').includes(`'${name}'`))).toEqual([]);
  const over = namesIn(/this\.writeOverMaterial\('(\w+)'/g);
  expect(over.length).toBeGreaterThan(1);
  expect(over.filter((name) => !bodyOf('writeMaterialState').includes(`'${name}'`))).toEqual([]);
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
    if (name === 'uniform3fv' && (args[0] as { name?: string } | null)?.name === 'uOrmScale') {
      told.set(program, (args[1] as number[])[1] as number);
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
    return take.mock.calls.map(([key]) => key.replace(/\|\d+(?=\|)/, ''));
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
    uniforms: ['uSharedColor', 'uTint', 'vEmissive', 'uModel'],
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
  const meshes = [of(1, 0), of(0.125, 2)] as const;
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
    if (name === 'uniform3fv' && at === 'uSharedColor')
      color = [...(args[1] as Float32Array)].slice(0, 3);
    if (name === 'uniform1f' && at === 'vEmissive') glow = args[1] as number;
    if (name === 'drawElements') drawn.push([color, glow]);
  }
  expect(drawn.filter(([, shared]) => !Number.isNaN(shared))).toEqual([
    [[1, 0.5, 0.25], 0],
    [[0.125, 0.5, 0.25], 2],
  ]);
  /* And a draw with a colour of its own takes that program too, where a hit once compiled another in the middle of a fight. */
  const take = vi.spyOn((renderer as unknown as { leans: LeanPrograms }).leans, 'take');
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  renderer.drawMesh(meshes[0], model);
  renderer.setMaterial({});
  renderer.drawMesh(meshes[0], model, 0, [1, 0, 0]);
  renderer.endFrame();
  expect(new Set(take.mock.calls.map(([key]) => key)).size).toBe(1);
});

/*
 * **A surface lit by a page is the standard one with the page's light added**, so what a plain surface goes without it goes
 * without too. It was counted among the shading models, which no lean program draws, and a stage with its light baked, the
 * very thing a phone is given to be fast, was drawn by the whole program.
 */
test('A LIGHTMAPPED SURFACE IS DRAWN LEAN, alone and in a batch', () => {
  const { canvas, calls } = recordingGl({
    extensions: ['EXT_color_buffer_float', 'KHR_parallel_shader_compile'],
    uniforms: ['uOrmScale', 'uModel'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ pointShadows: false }));
  const mesh = renderer.createMesh({
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    indices: new Uint32Array([0, 1, 2]),
    lightmapUvs: new Float32Array([0, 0, 1, 0, 0, 1]),
  });
  const page = renderer.createLightmap({
    width: 1,
    height: 1,
    irradiance: new Float32Array(3).fill(0.5),
    direction: new Uint8Array(4).fill(255),
  });
  const batch = renderer.createInstanced(mesh, 1);
  const placed = { ...createMeshInstances(1), lightmapRegions: new Float32Array([1, 1, 0, 0]) };
  placed.count = 1;
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const model = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const leans = (renderer as unknown as { leans: LeanPrograms }).leans;
  const take = vi.spyOn(leans, 'take');
  const frame = (material: SurfaceMaterial): void => {
    calls.length = 0;
    take.mockClear();
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.setMaterial(material);
    renderer.drawMesh(mesh, model);
    renderer.uploadInstanced(batch, placed);
    renderer.drawInstanced(batch, placed);
    renderer.endFrame();
  };
  const sources = new Map<string, string>();
  for (let k = 0; k < 60; k++) {
    frame({ model: lightmapModel(), modelMap: page });
    for (const asked of take.mock.calls) {
      const { vertex, fragment } = sourcesOf(asked);
      sources.set(asked[0], `${vertex}\n${fragment}`);
    }
  }
  expect([...sources.keys()].map((key) => key.replace(/\|\d+(?=\|)/, ''))).toEqual([
    'plain|lightmap|plain|dark',
    'instanced|lightmap|plain|dark',
  ]);
  for (const source of sources.values()) {
    expect(source).toContain('const bool MODEL_LIGHTMAP = true;');
    expect(source).toContain('const bool SURFACE_EXTRAS = false;');
  }
  expect([...sources.values()][1], 'a batch reads where on its page each is').toContain(
    'const bool LIGHTMAP_REGIONS = true;',
  );
  /* And once they have landed they draw, in the two draws of the frame. */
  let program: unknown = null;
  const drawn: unknown[] = [];
  for (const { name, args } of calls) {
    if (name === 'useProgram') program = args[0];
    if (name.startsWith('drawElements')) drawn.push(program);
  }
  const held = [...leans.all()].map((lean) => lean.program);
  expect(held).toHaveLength(2);
  expect(drawn.filter((of) => held.includes(of as WebGLProgram))).toHaveLength(2);
});

/*
 * **What a lean program goes without, no shading model reads**, and a posed mesh is no less plain for being posed. Neither was
 * ever drawn lean on this backend, so a person, who is all models and all posed, was drawn by the whole program from the
 * first game to the last.
 */
test('A SHADER HAS WHAT ITS SURFACE HAS AND NOTHING BESIDE, however it is posed and whatever shades it', () => {
  const { canvas } = recordingGl({
    extensions: ['EXT_color_buffer_float', 'KHR_parallel_shader_compile'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ pointShadows: false }));
  const geometry = {
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    uvs: new Float32Array(6),
    joints: new Float32Array(12),
    weights: new Float32Array(12).fill(0.25),
    indices: new Uint32Array([0, 1, 2]),
  };
  let mesh = renderer.createMesh(geometry);
  const image = renderer.createSurfaceTexture({ width: 1, height: 1 } as unknown as ImageBitmap);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const model = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const take = vi.spyOn((renderer as unknown as { leans: LeanPrograms }).leans, 'take');
  const keysOf = (
    material: SurfaceMaterial | null,
    blended?: TranslucentMeshOptions,
    dress = (): void => {},
  ): string[] => {
    take.mockClear();
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.setSkinPalette(model);
    renderer.setMaterial(material);
    dress();
    if (blended !== undefined) renderer.drawTranslucentMesh(mesh, model, 0.5, blended);
    else renderer.drawMesh(mesh, model);
    renderer.setSkinPalette(null);
    renderer.endFrame();
    return take.mock.calls.map(([key]) => key.replace(/\|\d+(?=\|)/, ''));
  };
  expect(keysOf(null)).toEqual(['skinned|plain|dark']);
  expect(keysOf({ model: skinModel() })).toEqual(['skinned|skin|plain|dark']);
  expect(keysOf({ model: eyeModel({ axis: [0, 0, 1] }) })).toEqual(['skinned|eye|plain|dark']);
  expect(keysOf({ model: skinModel() }, {}), 'blended').toEqual(['skinned|skin|plain|dark']);
  expect(keysOf(null, { glass: { transmission: 0.9, frost: 0 } })).toEqual(['skinned|glass|dark']);
  const leaf = { albedo: image, cutout: 0.5 };
  expect(keysOf(leaf)).toEqual(['skinned|cuts|dark']);
  expect(keysOf({ ...leaf, projection: { kind: 'triplanar', scale: 1 } })).toEqual([
    'skinned|cuts+world_uvs|dark',
  ]);
  expect(keysOf(null, undefined, () => renderer.setDitherFade(0.5))).toEqual(['skinned|cuts|dark']);
  expect(keysOf(null, undefined, () => renderer.setSurfaceTextureRelief(0.5))).toEqual([
    'skinned|extras|dark',
  ]);
  /* And the relief is the draw's it is set for: it once kept every later surface of the pass whole. */
  expect(
    keysOf(null, undefined, () => {
      renderer.setSurfaceTextureRelief(0.5);
      renderer.setSurfaceTextureRelief(0);
    }),
  ).toEqual(['skinned|plain|dark']);

  keysOf({ model: skinModel() });
  const { vertex, fragment } = sourcesOf(take.mock.calls[0] as Parameters<LeanPrograms['take']>);
  expect(vertex).toContain('uJointPalette');
  expect(fragment).toContain('const bool MODEL_SKIN = true;');
  expect(fragment).toContain('const bool SURFACE_EXTRAS = false;');
  expect(fragment).toContain('const bool SURFACE_CUTS = false;');

  /* Maps on a mesh with no coordinates read the one point they are offset to, so that point is handed over. */
  mesh = renderer.createMesh({ ...geometry, uvs: undefined });
  const handedOver = (material: SurfaceMaterial | null): boolean => {
    keysOf(material);
    const { fragment: made } = sourcesOf(take.mock.calls[0] as Parameters<LeanPrograms['take']>);
    return /\bin vec3 vUv;/.test(made);
  };
  expect([handedOver({ albedo: image, uOffset: 0.5 }), handedOver(null)]).toEqual([true, false]);
});

test('ALL THAT HAS BEEN DRAWN HAS ITS LEAN PROGRAM AT ONCE WHERE A GAME WAITS FOR THEM, one after another', async () => {
  for (const query of [QUERY, null]) {
    const { leans, state, take } = compiling(query);
    expect([take('a'), take('b')]).toEqual([null, null]);
    expect(state.linked, 'the first frames start none').toBe(0);
    const waited = leans.make(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    if (query !== null) expect(state.linked, 'one at a time').toBe(1);
    state.done = true;
    await waited;
    expect(state.linked).toBe(2);
    expect(take('a')).not.toBeNull();
    expect(take('b')).not.toBeNull();
  }
});

/* The other backend's tests of the same: `pipelineCache.test.ts`, which says why. */
describe('what is made', () => {
  const { SURFACE_CUTS, SURFACE_GLASS } = PART;
  function drawing(named: readonly FrameLamps[] = [], shown: ReadonlySet<FrameLamps> = new Set()) {
    const { leans, state, frames } = compiling(QUERY, new Set(named), shown);
    state.done = true;
    const made: string[] = [];
    const asks = (shape: string, lean: LeanAsk['lean'], lacks: number, lacksTinted: number) => () =>
      askFor(shape, {
        lean,
        lacks,
        lacksTinted,
        sources: (of, without) => {
          made.push(leanProgramKey(shape, without, of));
          return { vertex: 'v', fragment: 'f' };
        },
      });
    const draw = (shape: string, lean: LeanAsk['lean'], lacks = 7, lacksTinted = 7, over = false) =>
      leans.take(leanProgramKey(shape, lacks, lean), over, asks(shape, lean, lacks, lacksTinted));
    const prepare = (shape: string, lean: LeanAsk['lean']): string => {
      const key = leanProgramKey(shape, 7, lean);
      leans.prepare(key, asks(shape, lean, 7, 7));
      return key;
    };
    return { leans, frames, made, draw, prepare };
  }

  test('AND THAT OF WHAT WAS PREPARED AND NEVER DRAWN, under every lamp the game has shown', async () => {
    const shown = new Set<FrameLamps>();
    const { leans, made, draw, prepare } = drawing([], shown);
    const coat = prepare('coat', leanDraw(0, 'all'));
    prepare('leaf', leanDraw(SURFACE_CUTS, 'all'));
    prepare('wall', leanDraw(0, 'all'));
    await leans.makePrepared([coat]);
    expect(made, 'nothing before frames are drawn').toEqual([]);
    shown.add('none').add('bare');
    draw('wall', leanDraw(0, 'none'));
    expect(leans.left(true), 'the wall as it was drawn, and the coat twice').toBe(3);
    await leans.make(true);
    expect(made.sort()).toEqual(['coat|7|plain|bare', 'coat|7|plain|dark', 'wall|7|plain|dark']);
  });

  test('and in the middle of a game before its promise resolves', async () => {
    const { leans, frames, made, prepare } = drawing([], new Set<FrameLamps>(['none', 'all']));
    frames(LEAN_AFTER_FRAMES);
    await leans.makePrepared([prepare('coat', leanDraw(0, 'all'))]);
    expect(made.sort()).toEqual(['coat|7|plain', 'coat|7|plain|dark']);
    expect(leans.left(true)).toBe(0);
  });

  test('BY ITSELF ONLY THE PROGRAM OF WHAT IS PLAIN AND OPAQUE', () => {
    const { frames, made, draw } = drawing();
    frames(LEAN_AFTER_FRAMES);
    for (let k = 0; k < 4; k++) {
      draw('leaf', leanDraw(SURFACE_CUTS, 'all'));
      draw('pane', leanDraw(SURFACE_GLASS, 'none'));
      draw('wall', leanDraw(0, 'all'), 7, 7, true);
    }
    expect(made, 'neither a leaf, nor a pane, nor what is laid over the picture').toEqual([]);
    expect(draw('wall', leanDraw(0, 'all')), 'the same thing as a wall').toBeNull();
    expect(draw('wall', leanDraw(0, 'all'))).not.toBeNull();
    expect(made).toEqual(['wall|7|plain']);
    expect(draw('wall', leanDraw(0, 'all'), 7, 7, true), 'and then over it').not.toBeNull();
  });

  test('A LOADING SCREEN WAITS FOR THOSE AND NO MORE, and for those under a lamp it named', async () => {
    const { leans, made, draw } = drawing(['all']);
    draw('wall', leanDraw(0, 'none'));
    draw('leaf', leanDraw(SURFACE_CUTS, 'all'));
    draw('crowd', leanDraw(0, 'all', true), 9, 1);
    expect(leans.left(true)).toBe(3);
    await leans.make(true);
    expect(leans.left(true)).toBe(0);
    expect(made).toEqual(['wall|7|plain|dark', 'wall|7|plain', 'crowd|9|plain|untinted']);
  });

  test('ALL OF THEM WHERE A GAME ASKS FOR ALL, each as it was drawn, until it is told to stop', async () => {
    const { leans, made, draw } = drawing();
    for (const shape of ['a', 'b', 'c', 'd']) draw(shape, leanDraw(SURFACE_CUTS, 'all'));
    expect([leans.left(true), leans.left('all')]).toEqual([0, 4]);
    const menu = new AbortController();
    await leans.make('all', () => made.length === 2 && menu.abort(), menu.signal);
    expect(made).toEqual(['a|7|cuts', 'b|7|cuts']);
    expect(draw('a', leanDraw(SURFACE_CUTS, 'all'))).not.toBeNull();
    await leans.make('all');
    expect(leans.left('all')).toBe(0);
    expect(made).toHaveLength(4);
  });
});

test('and one the driver refuses is not waited for again', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { leans, state, take } = compiling(QUERY);
  state.done = true;
  state.links = false;
  take();
  await leans.make(true);
  expect(take()).toBeNull();
  expect(state.linked).toBe(1);
  warn.mockRestore();
});

test('A RENDERER TOLD TO WAIT FOR THEM DRAWS ITS NEXT FRAME WITH LEAN PROGRAMS', async () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  camera.updateMatrices(1);
  const mesh = renderer.createMesh({
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    indices: new Uint32Array([0, 1, 2]),
  });
  const frame = (): void => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.drawMesh(mesh, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    renderer.endFrame();
  };
  const lean = (): number =>
    calls.filter(
      ({ name, args }) =>
        name === 'shaderSource' && String(args[1]).includes('const bool SURFACE_EXTRAS = false;'),
    ).length;
  frame();
  await renderer.ready();
  expect(lean(), 'which a wait for what was started does not').toBe(0);
  const told: [number, number][] = [];
  await renderer.ready({ leanShaders: true, onProgress: (made, of) => told.push([made, of]) });
  expect(lean()).toBeGreaterThan(0);
  expect(told, 'and a loading bar is told of it').toEqual([
    [0, 1],
    [1, 1],
  ]);
});
