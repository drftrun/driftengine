/**
 * The scene's alpha is the surface's share of each pixel, and the composite darkens only that share
 * with ambient occlusion (`sceneCoverage.ts`). These hold the three places that can lose it: a
 * blended pipeline that raises the share, a temporal pass that replaces it, and the composite.
 *
 * **The scan is the point.** Every blend in the renderer and in the two packages that draw blended
 * work into the scene is read here, so a pass added later with the premultiplied `over` alpha every
 * pass used to carry fails by name rather than darkening its translucency by the corners behind it.
 */
import { expect, test, vi } from 'vitest';

import { Renderer } from './backend/webgl2/renderer.ts';
import { PipelineCache } from './backend/webgpu/pipelineCache.ts';
import { Mesh } from './mesh.ts';
import { resolveRenderQuality } from './renderQuality.ts';
import { recordingGl } from './rendererHarness.ts';
import { hairModel } from './surfaceModel.ts';
import {
  CANVAS_ALPHA_COVERS,
  SCENE_ALPHA_COVERS,
  SCENE_OPAQUE_OVER_PAGE,
  blendCovering,
  drawsOnCanvas,
  holdsScene,
} from './sceneCoverage.ts';
import { RUSH_FRAG } from './shaders/rush.ts';
import { reconResolveWgsl } from './shaders/recon/resolve.wgsl.ts';
import { TEMPORAL_RESOLVE_FRAG } from './shaders/temporalResolve.ts';

/* `import.meta.glob` is declared in `build/shaderComments.test.ts`, which says why. */
const SOURCES = Object.entries({
  ...import.meta.glob('./**/*.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../../../ui2d/src/*.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../../../splats/src/*.ts', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
}).filter(([id]) => !id.endsWith('.test.ts'));

/** The three shares as `src/dst` pairs, the only alpha a blend into the scene may carry. */
const SHARES = new Set(['zero/one-minus-src-alpha', 'zero/src-alpha', 'zero/one']);

/*
 * The blends that are not into the scene, each with what they write into instead. Counted rather
 * than listed, so a second blend appearing in one of these files is read like any other.
 */
const ELSEWHERE_WEBGPU: Record<string, number> = {
  /*
   * The order-independent accumulation, which the composite then transmits. Its revealage target
   * multiplies by `1 - a`, which is the covering shape, so it is not counted here.
   */
  './backend/webgpu/flatPass.ts': 1,
  /*
   * Its own accumulation (the revealage as above) and its resolve. Its blit is the exception and is
   * not counted: it writes the share back to 1, and over a page covers as every other draw does.
   */
  './backend/webgpu/gpuDrivenPass.ts': 2,
  /* The reflection's own target, and the bloom pyramid. */
  './backend/webgpu/postPass.ts': 2,
  /* The glass tint maps a shadow lookup reads. */
  './backend/webgpu/glassTintPass.ts': 1,
  /* An opaque draw over a page, which leaves none of it showing, and one that knows its own shade: no share of anything. */
  './sceneCoverage.ts': 2,
};
const ELSEWHERE_WEBGL2: Record<string, number> = {
  /* The three shares themselves, and the two opaque writes: over a page, and of what knows its own shade. */
  './sceneCoverage.ts': 5,
  /* The order-independent accumulation and revealage. */
  './oitPass.ts': 2,
  /* The bloom pyramid. */
  './bloomPass.ts': 1,
  /* The reflection's own target; its resolve keeps the share. */
  './ssrPass.ts': 1,
  /* The glass tint maps. */
  './sunGlassTint.ts': 1,
  './pointGlassTint.ts': 1,
};

/** Lines of code, not of prose: a comment may name a blend call without making one. */
function codeOf(source: string): string {
  return source
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      return !trimmed.startsWith('*') && !trimmed.startsWith('//') && !trimmed.startsWith('/*');
    })
    .join('\n');
}

test('EVERY BLENDED DRAW INTO THE SCENE STATES WHAT IT DOES TO THE SURFACE SHARE', () => {
  const outside: Record<string, number> = {};
  const unshared: string[] = [];
  for (const [id, source] of SOURCES) {
    for (const match of codeOf(source).matchAll(/alpha:\s*\{([^}]*)\}/g)) {
      const body = match[1] ?? '';
      const src = /srcFactor:\s*'([^']+)'/.exec(body)?.[1];
      const dst = /dstFactor:\s*'([^']+)'/.exec(body)?.[1];
      if (SHARES.has(`${String(src)}/${String(dst)}`)) continue;
      outside[id] = (outside[id] ?? 0) + 1;
      if (ELSEWHERE_WEBGPU[id] === undefined)
        unshared.push(`${id}: alpha ${String(src)}/${String(dst)}`);
    }
  }
  expect(unshared, 'a WebGPU blend whose alpha is not one of SCENE_ALPHA_*').toEqual([]);
  expect(outside).toEqual(ELSEWHERE_WEBGPU);
});

test('AND ON WEBGL2 ONLY THE SHARES SET A BLEND, OUTSIDE THE TARGETS THAT ARE NOT THE SCENE', () => {
  /* `blendFunc` gives alpha the colour's factors, which is the `over` that raised the share. */
  const raw: Record<string, number> = {};
  for (const [id, source] of SOURCES) {
    const count = [...codeOf(source).matchAll(/\.blendFunc(Separate)?\(/g)].length;
    if (count > 0) raw[id] = count;
  }
  expect(raw).toEqual(ELSEWHERE_WEBGL2);
});

test('THE COMPOSITE DARKENS ONLY THE SURFACE SHARE OF A PIXEL', () => {
  const source = RUSH_FRAG.replace(/\s+/g, ' ');
  expect(source).toContain('float through = clamp(sampled.a, 0.0, 1.0);');
  /* Over a page the alpha is the page's share, so the surface's is whole: `transparentCanvas`. */
  expect(source).toContain('float share = uOverPage != 0 ? 1.0 : through;');
  expect(source).toContain('textureLod(uAo, vUv + uAoOffset, 0.0).r, uAoStrength * share)');
});

/*
 * A temporal resolve replaces the scene with what it resolved, and a reconstruction composites a
 * picture of its own: either writing an alpha of 1 hands the composite a frame with nothing in
 * front of anything, which was the defect.
 */
test('THE SHARE SURVIVES THE TEMPORAL RESOLVE AND THE RECONSTRUCTION', () => {
  const taa = TEMPORAL_RESOLVE_FRAG.replace(/\s+/g, ' ');
  const writes = [...taa.matchAll(/fragColor = vec4\(([^;]*)\);/g)].map((m) => m[1] ?? '');
  expect(writes.length).toBeGreaterThan(0);
  for (const write of writes) expect(write).toMatch(/, share$/);
  expect(taa).toContain('float share = sampled.a;');

  const recon = reconResolveWgsl().replace(/\s+/g, ' ');
  expect(recon).toContain('let share = reconSceneShare(i32(id.x), y);');
  expect(recon).toContain('vec4<f32>(value, share)');
  expect(recon).not.toContain('vec4<f32>(value, 1.0)');
});

/*
 * Cards of hair say how deep they lie themselves, and the occlusion made dirty smears of them: none of theirs is left to it.
 */
test('HAIR IS LEFT ALONE BY THE OCCLUSION, on the frame, and what comes after it is not', () => {
  const { gl, canvas, calls } = recordingGl({});
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: true }));
  const mesh = new Mesh(gl, {
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    indices: new Uint32Array([0, 1, 2]),
  });
  const model = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const said: string[] = [];
  let [enabled, alpha, read] = [false, '', 0];
  const note = (what: string): void => {
    void renderer.frameBudget;
    for (; read < calls.length; read++) {
      const call = calls[read];
      if (call?.name === 'enable' && call.args[0] === gl.BLEND) enabled = true;
      if (call?.name === 'disable' && call.args[0] === gl.BLEND) enabled = false;
      if (call?.name === 'blendFuncSeparate') alpha = call.args.join('/');
      if (call?.name === 'drawElements') said.push(`${what}: ${enabled ? alpha : 'off'}`);
    }
  };
  renderer.beginFrame([0, 0, 0]);
  note('');
  renderer.setMaterial({ model: hairModel() });
  renderer.drawMesh(mesh, model);
  note('hair');
  renderer.drawMesh(mesh, model, 2);
  note('hair on a layer');
  renderer.setMaterial(null);
  renderer.drawMesh(mesh, model);
  note('skin');
  const none = `${gl.ONE}/${gl.ZERO}/${gl.ZERO}/${gl.ZERO}`;
  expect(said).toEqual([`hair: ${none}`, `hair on a layer: ${none}`, 'skin: off']);
});

/*
 * **Over a page an opaque draw writes none of it**, on either backend, wherever it falls among the
 * blended ones, and what covers the canvas after the present adds to its cover instead. What each
 * looks like is `scripts/transparent-check.mjs`'s question; that the state reaches the draw is this
 * one's.
 */
test('OVER A PAGE AN OPAQUE DRAW HIDES IT, before a blended draw and after one', () => {
  const blendAt = (transparentCanvas: boolean): string[] => {
    const { gl, canvas, calls } = recordingGl({});
    const renderer = new Renderer(canvas, resolveRenderQuality({ transparentCanvas }));
    const mesh = new Mesh(gl, {
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      colors: new Float32Array(9).fill(1),
      emissive: new Float32Array(3),
      indices: new Uint32Array([0, 1, 2]),
    });
    const model = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const said: string[] = [];
    let enabled = false;
    let alpha = '';
    let read = 0;
    const note = (what: string): void => {
      /* Reading the budget makes the draws held back for a run. See `drawRun.ts`. */
      void renderer.frameBudget;
      for (; read < calls.length; read++) {
        const call = calls[read];
        if (call?.name === 'enable' && call.args[0] === gl.BLEND) enabled = true;
        if (call?.name === 'disable' && call.args[0] === gl.BLEND) enabled = false;
        if (call?.name === 'blendFuncSeparate') alpha = call.args.slice(2).join('/');
        if (call?.name === 'drawElements') said.push(`${what}: ${enabled ? alpha : 'off'}`);
      }
    };
    renderer.beginFrame([0, 0, 0]);
    note('');
    renderer.drawMesh(mesh, model);
    note('opaque');
    renderer.drawTranslucentMesh(mesh, model, 0.5);
    note('blended');
    renderer.drawMesh(mesh, model);
    note('opaque');
    return said;
  };
  const { gl } = recordingGl({});
  const hides = `${gl.ZERO}/${gl.ZERO}`;
  const covers = `${gl.ZERO}/${gl.ONE_MINUS_SRC_ALPHA}`;
  expect(blendAt(false)).toEqual(['opaque: off', `blended: ${covers}`, 'opaque: off']);
  expect(blendAt(true)).toEqual([`opaque: ${hides}`, `blended: ${covers}`, `opaque: ${hides}`]);
});

test('AND ON WEBGPU THE CACHE SAYS IT, for the scene and for the canvas after it', () => {
  const made: GPURenderPipelineDescriptor[] = [];
  const device = {
    createRenderPipeline: vi.fn((d: GPURenderPipelineDescriptor) => made.push(d)),
  } as unknown as GPUDevice;
  const cache = (over: 'no' | 'scene' | 'canvas'): PipelineCache =>
    new PipelineCache(device, 'rgba8unorm', 1, true, false, over);
  expect(cache('no').opaqueTarget.blend).toBeUndefined();
  expect(cache('scene').opaqueTarget.blend).toBe(SCENE_OPAQUE_OVER_PAGE);
  expect(cache('canvas').opaqueTarget.blend, 'the canvas is written whole').toBeUndefined();

  const color: GPUBlendComponent = { srcFactor: 'one', dstFactor: 'one', operation: 'add' };
  const covering = (): GPURenderPipelineDescriptor =>
    ({
      fragment: {
        targets: [{ format: 'rgba8unorm', blend: { color, alpha: SCENE_ALPHA_COVERS } }],
      },
    }) as unknown as GPURenderPipelineDescriptor;
  const alphaOf = (): GPUBlendComponent | undefined =>
    [...(made.at(-1)?.fragment?.targets ?? [])][0]?.blend?.alpha;
  cache('scene').get('a', covering);
  expect(alphaOf()).toBe(SCENE_ALPHA_COVERS);
  cache('canvas').get('a', covering);
  expect(alphaOf()).toBe(CANVAS_ALPHA_COVERS);
});

/** A context that keeps the alpha half of the last blend it was given. */
function blendedAlpha(): { gl: WebGL2RenderingContext; alpha: () => string } {
  let last = '';
  const gl = {
    ZERO: 0,
    ONE: 1,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    blendFuncSeparate: (_s: number, _d: number, source: number) =>
      (last = source === 1 ? 'one' : 'zero'),
  };
  return { gl: gl as unknown as WebGL2RenderingContext, alpha: () => last };
}

test('WHAT COVERS A CANVAS THAT HOLDS NO SCENE COVERS IT, so an interface on a canvas of its own hides the page', () => {
  /* A game with its menus on a second canvas and no renderer there: its panels let the page through whatever their alpha,
     since a share of a surface was written where the browser reads a cover. */
  const own = blendedAlpha();
  blendCovering(own.gl, 1, own.gl.ONE_MINUS_SRC_ALPHA);
  expect(own.alpha()).toBe('one');
});

test('and one that holds a scene keeps the share the occlusion reads, until the frame is presented over a page', () => {
  const scene = blendedAlpha();
  holdsScene(scene.gl, false);
  blendCovering(scene.gl, 1, scene.gl.ONE_MINUS_SRC_ALPHA);
  expect(scene.alpha()).toBe('zero');
  const over = blendedAlpha();
  holdsScene(over.gl, true);
  blendCovering(over.gl, 1, over.gl.ONE_MINUS_SRC_ALPHA);
  expect(over.alpha()).toBe('zero');
  drawsOnCanvas(over.gl, true);
  blendCovering(over.gl, 1, over.gl.ONE_MINUS_SRC_ALPHA);
  expect(over.alpha()).toBe('one');
});
