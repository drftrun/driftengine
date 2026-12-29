import { THERE_FOR_FRAMES } from '../../skippedDraws.ts';
import { expect, test, vi } from 'vitest';
import { mat4 } from 'gl-matrix';

import { Mesh } from '../../mesh.ts';
import { Renderer } from './renderer.ts';
import { lightBlockLayout, type LightBlock } from '../../lightBlock.ts';
import { recordingGl } from '../../rendererHarness.ts';
import { BloomPass } from '../../bloomPass.ts';
import { createEnvironment } from '../../environment.ts';
import { computeLightMatrix } from '../../lightMatrix.ts';
import { Camera } from '../../camera.ts';
import { ParticlePool } from '../../particlePool.ts';
import { MeshBuilder } from '../../../geometry/meshBuilder.ts';
import { LIGHT_RECORD, LIGHT_TEXELS } from '../../clusteredLights.ts';
import { resolveRenderQuality } from '../../renderQuality.ts';
import type { PassContext } from '../../pass.ts';
import {
  BONE_PLACES_TEXTURE_UNIT,
  BONE_TURNS_TEXTURE_UNIT,
  CLOTH_PARTICLES_TEXTURE_UNIT,
  EMISSIVE_TEXTURE_UNIT,
  INSTANCE_CLOCKS_TEXTURE_UNIT,
  MODEL_MAP_TEXTURE_UNIT,
  NORMAL_TEXTURE_UNIT,
  ORM_TEXTURE_UNIT,
  SURFACE_TEXTURE_UNIT,
} from '../../lightBudget.ts';
import { createMeshInstances } from '../../instances.ts';
import { eyeModel, hairModel, skinModel } from '../../surfaceModel.ts';
import type { WaterBody } from '../../waterRenderer.ts';
import { createWavePoint, wavePointAt } from '../../waveField.ts';

/**
 * Whether order-independent transparency is on, asked the only way a caller can ask it.
 *
 * `oitActive` is private and there is no accessor for it, which is right: what a consumer is
 * exposed to is not the flag but what `drawTranslucentMesh` *does*. With the effect on the draw is
 * recorded and replayed twice at the end of the pass, so nothing reaches `drawElements` at submit
 * time; with it off the pane is blended immediately, in the order this loop submits them. One
 * `drawElements` means sorted and none means accumulated, and that is the difference the whole
 * capability is.
 */
const GEOMETRY = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array([1, 1, 1, 1, 1, 1, 1, 1, 1]),
  emissive: new Float32Array([0, 0, 0]),
  indices: new Uint32Array([0, 1, 2]),
};

function submitOneTranslucentPane(sceneSamples: number): number {
  /*
   * The extension is what makes this pair about the sample count and nothing else. Without it
   * `OitPass` refuses one step earlier, for the float colour buffer the accumulation needs, and
   * both profiles below would come out sorted for a reason neither test is about.
   */
  const { gl, canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, orderIndependent: true, sceneSamples }),
  );
  const mesh = new Mesh(gl, GEOMETRY);

  renderer.beginFrame([0, 0, 0]);
  const before = calls.filter((call) => call.name === 'drawElements').length;
  renderer.drawTranslucentMesh(mesh, mat4.create(), 0.5);
  return calls.filter((call) => call.name === 'drawElements').length - before;
}

/**
 * Make the draws a renderer is holding back for a run, so a test can read the calls they came to. Asking
 * what the frame has drawn is what makes them. See `drawRun.ts`.
 */
function madeBy(renderer: Renderer): void {
  void renderer.frameBudget;
}

/**
 * **The guard the other backend has and this one did not.**
 *
 * `SceneTarget.depthAttachment()` hands back `this.depth`, and with samples above one the frame is
 * not drawn into that texture: `ensureSize` attaches `msaaDepth`, a renderbuffer, and the texture
 * is written only by the depth blit at the end of `resolve` — a blit which itself only runs when
 * something else asked for depth, so with occlusion, motion blur and depth of field all off it
 * never runs at all. The two order-independent passes would then reject a pane against the
 * previous frame's depth, or against a texture the frame has never written.
 *
 * WebGPU excludes multisampling from the same decision and says why. Two backends compositing
 * different pictures from the same profile is the disagreement the parity rule exists to prevent.
 */
test('leaves the translucent set sorted when the scene is multisampled', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  expect(submitOneTranslucentPane(4), 'blended in submission order, immediately').toBe(1);
  vi.restoreAllMocks();
});

/**
 * The control, and without it the test above proves nothing: if a single-sampled profile also
 * drew the pane immediately, the assertion would be reporting an effect that never switches on
 * rather than one excluded by the sample count.
 */
test('records the translucent set for the resolve when the scene is single-sampled', () => {
  expect(submitOneTranslucentPane(1), 'held for the two passes at the end of the frame').toBe(0);
});

/**
 * **Said once and not per frame**, on the terms every other refusal in this file keeps: a profile
 * that asks for the effect and cannot have it is a quality setting that silently does not apply,
 * which is the class of fault `capabilityClamp` and the bloom warning beside it exist to avoid.
 * A graphics screen can put a player either side of this guard with an antialiasing switch.
 */
test('says once that multisampling excludes the effect, rather than only sorting', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { canvas } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, orderIndependent: true, sceneSamples: 4 }),
  );

  renderer.beginFrame([0, 0, 0]);
  renderer.beginFrame([0, 0, 0]);

  const said = warn.mock.calls
    .map((call) => String(call[0]))
    .filter((line) => line.includes('order-independent transparency'));
  expect(said, 'once for the renderer, not once a frame').toHaveLength(1);
  expect(said[0], 'and it names the reason, so the setting can be found').toMatch(/multisampl/);
  vi.restoreAllMocks();
});

/**
 * **A probe bake no longer reads anything back, and that is the change worth pinning.**
 *
 * A bake used to fill the cube *and* read it back, project it onto spherical harmonics and raise
 * `uEnvIrradianceEnabled` — from that frame on every diffuse surface in the world took its ambient
 * from the projection instead of from the values the consumer wrote into `Environment`. The
 * coupling was known and documented; the choice did not exist, and what it cost the consumer who
 * reported it was the whole scene changing what lights it, once, mid-session, at whatever moment
 * their bake landed. Filed four times over two days as four different bugs.
 *
 * The diffuse term is a level of the probe array now, convolved on the GPU at bake time, so there
 * is nothing to read back on either path. **Six `readPixels` a bake became none**, and with them
 * went the two-backend timing skew that needed a second gate uniform to paper over.
 *
 * `ProbeBakeOptions.irradiance` survives with its meaning intact and is now purely a uniform:
 * `uProbeGridAmbient`, which `flat.test.ts` asserts collapses the whole term at zero, and which
 * the exit page measures against a scene rendered without a grid.
 */
function probeFaceReads(options?: Parameters<Renderer['bakeReflectionProbe']>[3]): number {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  const before = calls.length;

  const baked = renderer.bakeReflectionProbe([0, 1, 0], [0, 0, 0], () => {}, options);
  expect(baked, 'the bake must have run, or this asserts nothing').toBe(true);

  return calls.slice(before).filter((call) => call.name === 'readPixels').length;
}

test('a probe bake reads nothing back, whatever the caller asked for', () => {
  expect(probeFaceReads(), 'the default reads no face back').toBe(0);
  expect(probeFaceReads({ irradiance: true }), 'nor does asking for the ambient').toBe(0);
  expect(probeFaceReads({ irradiance: false }), 'nor does declining it').toBe(0);
});

/*
 * **A single baked probe is a grid of one, and that is what makes there be one code path.**
 *
 * `bakeReflectionProbe` is the API every scene that has ever run on this engine calls, and it now
 * declares a lattice of `[1, 1, 1]` and fills layer zero of it. A commit that gave the single probe
 * its own path would pass every other test in this file and fail here.
 */
/*
 * **A bounce bake lights what its probes see by the grid, and an ordinary bake does not.** One sweep
 * of the grid holds one bounce, which left a courtyard's arcades two stops under a reference render.
 * `bounce` keeps the array bound while the faces are drawn. Nothing attaches the array then, since
 * the faces go into their own cube, so the feedback-loop rule is not broken. And never before every
 * probe is filled, when the array is not readable.
 */
test('A BOUNCE BAKE READS THE GRID IT IS REFILLING, ONCE THE GRID IS WHOLE, AND A PLAIN BAKE NEVER DOES', () => {
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  const env = createEnvironment();
  const camera = new Camera();
  expect(renderer.setProbeGrid({ origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 1, 1] })).toBe(
    true,
  );
  const draw = (probeCamera: Camera): void => {
    renderer.bindMeshPass(probeCamera, env);
  };
  const TEXTURE_2D_ARRAY = 0x8c1a;

  /** The grid's own texture: whatever was bound to the array target when two layers were stored. */
  const arrayTexture = (): unknown => {
    let bound: unknown = null;
    for (const call of calls) {
      if (call.name === 'bindTexture' && call.args[0] === TEXTURE_2D_ARRAY) bound = call.args[1];
      if (call.name === 'texStorage3D' && call.args[5] === 2) return bound;
    }
    return null;
  };
  /** Whether a bake bound the grid's texture for reading while its faces were drawn. */
  const readsGrid = (bake: () => void): boolean => {
    const from = calls.length;
    bake();
    const grid = arrayTexture();
    expect(grid, 'the grid must have been allocated, or this asserts nothing').not.toBeNull();
    return calls
      .slice(from)
      .some(
        (call) =>
          call.name === 'bindTexture' && call.args[0] === TEXTURE_2D_ARRAY && call.args[1] === grid,
      );
  };

  expect(
    readsGrid(() => renderer.bakeProbe(0, [0, 0, 0], draw, { bounce: true })),
    'the first probe of a grid never baked has nothing to read',
  ).toBe(false);
  renderer.bakeProbe(1, [0, 0, 0], draw);
  expect(
    readsGrid(() => renderer.bakeProbe(0, [0, 0, 0], draw)),
    'a plain bake lights its faces by the ambient, as before',
  ).toBe(false);
  expect(
    readsGrid(() => renderer.bakeProbe(0, [0, 0, 0], draw, { bounce: true })),
    'a bounce bake of a whole grid reads it',
  ).toBe(true);
  /* And the frame after reads it, whichever bake came last. */
  expect(readsGrid(() => renderer.bindMeshPass(camera, env))).toBe(true);
});

test('A PROBE BAKED A FEW FACES AT A TIME IS CONVOLVED ONCE, when its last face lands', () => {
  /*
   * A bake is six scene draws, and a scene of millions of triangles makes that the most expensive
   * thing in a frame. Spread over calls, each draws only the faces it is asked for into the capture,
   * and the convolution into the layer, which reads all six, waits for the sixth. Read off the calls:
   * a face is framebufferTexture2D on the capture, and the convolution is framebufferTextureLayer.
   */
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  expect(renderer.setProbeGrid({ origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 1, 1] })).toBe(
    true,
  );
  let drawn = 0;
  const bake = (faces: readonly [number, number]): { faces: number; convolved: boolean } => {
    const from = calls.length;
    drawn = 0;
    renderer.bakeProbe(1, [0, 0, 0], () => drawn++, { faces });
    const made = calls.slice(from);
    return {
      faces: drawn,
      convolved: made.some((call) => call.name === 'framebufferTextureLayer'),
    };
  };
  expect(bake([0, 2]), 'the first two faces, and nothing to convolve yet').toEqual({
    faces: 2,
    convolved: false,
  });
  expect(bake([2, 2])).toEqual({ faces: 2, convolved: false });
  expect(bake([4, 2]), 'the last two, and the layer is written').toEqual({
    faces: 2,
    convolved: true,
  });
  /* A bake that asks for nothing is all six faces, as before. */
  drawn = 0;
  renderer.bakeProbe(0, [0, 0, 0], () => drawn++);
  expect(drawn).toBe(6);
});

test('A CROSSFADING GRID WRITES EACH SWEEP INTO A SET THE SHADING IS NOT READING', () => {
  /*
   * Three sets of layers, the newest sweep written into the one neither end of the blend holds.
   * Read off the convolution: framebufferTextureLayer(target, attachment, texture, level, layer).
   */
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  expect(
    renderer.setProbeGrid({
      origin: [0, 0, 0],
      spacing: [1, 1, 1],
      counts: [2, 1, 1],
      crossfade: true,
    }),
  ).toBe(true);
  const storage = calls.filter((call) => call.name === 'texStorage3D').at(-1);
  expect(storage?.args[5], 'three sets of two').toBe(6);
  const layerOf = (probe: number): unknown => {
    const from = calls.length;
    renderer.bakeProbe(probe, [0, 0, 0], () => {});
    return calls.slice(from).find((call) => call.name === 'framebufferTextureLayer')?.args[4];
  };
  expect([layerOf(0), layerOf(1)], 'the first sweep, the first set').toEqual([0, 1]);
  expect([layerOf(1), layerOf(0)], 'the second, the second').toEqual([3, 2]);
  expect([layerOf(0), layerOf(1)], 'the third, the third').toEqual([4, 5]);
  expect(layerOf(0), 'and round again').toBe(0);
});

test('baking one probe declares a grid of one and fills its only layer', () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  const before = calls.length;
  expect(renderer.bakeReflectionProbe([2, 1, 3], [0, 0, 0], () => {})).toBe(true);
  const made = calls.slice(before);

  /* texStorage3D(target, levels, internalformat, width, height, depth) */
  const storage = made.find((call) => call.name === 'texStorage3D');
  expect(storage, 'the array is allocated for the grid').toBeDefined();
  expect(storage?.args[5], 'one layer, because the grid is one probe').toBe(1);
  /* An octahedral edge of twice the 64-texel face, per `octahedralEdgeFor`. */
  expect(storage?.args[3]).toBe(128);

  const layers = made
    .filter((call) => call.name === 'framebufferTextureLayer')
    .map((call) => call.args[4]);
  expect(layers.length, 'one attach per level of the chain').toBeGreaterThan(0);
  for (const layer of layers) expect(layer, 'always layer zero').toBe(0);
});

/*
 * Rebaking must not throw the layers away. `bakeReflectionProbe` declares its grid on every call,
 * and `demo/dev/probe.html` bakes every frame — reallocating there would be a texture created and
 * destroyed sixty times a second, which reads as a memory leak rather than as a redundant call.
 */
test('rebaking the same probe does not reallocate the array', () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  renderer.bakeReflectionProbe([2, 1, 3], [0, 0, 0], () => {});
  const before = calls.length;
  renderer.bakeReflectionProbe([2, 1, 3], [0, 0, 0], () => {});
  const again = calls.slice(before).filter((call) => call.name === 'texStorage3D');
  expect(again, 'the same grid keeps the layers it has').toHaveLength(0);
});

/**
 * The colour replay reaches this backend too, which is the half a WebGPU-only test cannot say.
 *
 * `drawSceneCasters` is the counterpart of `drawShadowCasters`, so one caster enumeration can
 * serve a mirror or a probe face as well as the shadow cascade. What is asserted here is that the
 * enumeration is actually driven on this backend and that a sink arrives with every shape on it —
 * the failure this guards is the one the two-backends rule was written for, a verb added to one
 * renderer and reimplemented differently or not at all on the other.
 */
test('replays a caster enumeration into the colour pass on this backend as well', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);

  let sinkSeen: unknown = null;
  let drewWithMaterial = false;
  renderer.drawSceneCasters((sink) => {
    sinkSeen = sink;
    sink.mesh(mesh, mat4.create(), null);
    drewWithMaterial = true;
  });

  expect(sinkSeen, 'the enumeration ran and was handed a sink').not.toBeNull();
  const sink = sinkSeen as Record<string, unknown>;
  for (const shape of ['mesh', 'skinnedMesh', 'instanced', 'scatter']) {
    expect(typeof sink[shape], `the sink answers ${shape}`).toBe('function');
  }
  expect(drewWithMaterial, 'and a draw carrying a material was accepted').toBe(true);
});

/**
 * A run of entries sharing one material binds it once, which is most of what a replay costs.
 *
 * `ShadowCasterSink`'s material is optional and omitting it means *no material* rather than
 * *unchanged*, so the sink had no way of being told one was still standing and bound per entry. On
 * this backend a bind is a `useProgram` and a whole material write for every flat program; on the
 * other it is a slot out of a ring that skips draws once it runs out. A consumer wrote a sink of
 * its own over the public verbs to get exactly this, which is the shape of report worth closing
 * rather than answering.
 *
 * Counted on `setMaterial` rather than on GL calls because that is the claim: one bind per
 * material, not one per entry. The draw count is asserted beside it so that a sink which skipped
 * the *draw* instead of the bind fails here rather than passing quietly.
 */
test('binds a replayed material once for the run of draws that share it', () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  const binds = vi.spyOn(renderer, 'setMaterial');
  /* Two references, and structurally different so that a deep compare would agree with them. */
  const stone = { roughnessScale: 0.8 };
  const glass = { roughnessScale: 0.1 };

  renderer.beginFrame([0, 0, 0]);
  const before = calls.filter((call) => call.name === 'drawElements').length;
  renderer.drawSceneCasters((sink) => {
    for (const material of [stone, stone, stone, glass, glass, glass]) {
      sink.mesh(mesh, mat4.create(), material);
    }
  });
  madeBy(renderer);

  expect(
    calls.filter((call) => call.name === 'drawElements').length - before,
    'every entry in the run drew',
  ).toBe(6);
  expect(binds.mock.calls.length, 'and the six of them bound two materials').toBe(2);
});

/**
 * The replay assumes nothing about what the pass around it left bound.
 *
 * The dedupe holds one reference, and a caller is free to set a material between two replays —
 * the mirror does, since it draws its own water. Carrying the standing material across a call
 * would paint the second replay's first run with whatever the frame set in between, which is a
 * wrong picture rather than a slow one.
 */
test('binds a replayed material again when something else moved it in between', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  const stone = { roughnessScale: 0.8 };
  const water = { roughnessScale: 0.05 };

  renderer.beginFrame([0, 0, 0]);
  renderer.drawSceneCasters((sink) => sink.mesh(mesh, mat4.create(), stone));
  renderer.setMaterial(water);
  renderer.drawMesh(mesh, mat4.create());

  const binds = vi.spyOn(renderer, 'setMaterial');
  renderer.drawSceneCasters((sink) => sink.mesh(mesh, mat4.create(), stone));

  expect(binds.mock.calls.length, 'the second replay bound its own material back').toBe(1);
});

/**
 * **The black page this whole budget exists for.**
 *
 * `flat` at the engine's own budget declared 440 rows of the fragment uniform grid and an Adreno
 * 740 offers 256, so the program did not link, `compileProgram` threw out of this constructor, and
 * a game that awaited `createRenderer` got no renderer, no reason and no frame. Reported from
 * outside exactly that way, with the splash covering the first second of it. Then it was built with
 * as many lamps as fitted, eight or four, and the same scene was lit by a quarter of them there.
 *
 * The device numbers here are the reported ones and the least WebGL2 allows. The lamps are in a
 * block (`lightBlock.ts`), so what is asserted is that neither gives up one.
 */
test('A PHONE SHADES EVERY LAMP A DESKTOP DOES, on 256 fragment vectors and on the 224 every one is promised', () => {
  for (const vectors of [256, 224]) {
    const { canvas } = recordingGl({ fragmentUniformVectors: vectors, refuseLinkAbove: vectors });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const renderer = new Renderer(canvas, resolveRenderQuality({ clusteredLights: true }));
    expect(renderer.shadedLights, `${vectors}`).toBe(16);
    expect(renderer.shadedAreaLights, `${vectors}`).toBe(4);
    expect(renderer.movingSunMatrix, 'and has room for what else asks').toBe(true);
    expect(warn.mock.calls.join(' '), 'with nothing to say').not.toContain('uniform vectors');
    warn.mockRestore();
  }
});

/**
 * And its lamps' shadows with them: `pointShadows: false` was the only lever there was, and it paid a
 * whole feature on every part under 440.
 */
test('keeps point shadows compiled in on the part that could not link the full shader', () => {
  const { canvas } = recordingGl({ fragmentUniformVectors: 256, refuseLinkAbove: 256 });
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  const renderer = new Renderer(canvas, resolveRenderQuality({}));

  expect(renderer.quality.pointShadows, 'the feature was not what got paid').toBe(true);
  expect(renderer.sampledShadowLights, 'and it samples every slot the shader declares').toBe(
    renderer.shadedLights,
  );
  vi.restoreAllMocks();
});

/** A device with room is left alone, so nothing above pays for the device below it. */
test('keeps the full light budget on a part with room for it', () => {
  const { canvas } = recordingGl();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  const renderer = new Renderer(canvas, resolveRenderQuality({}));

  expect(renderer.shadedLights).toBe(16);
  expect(renderer.shadedAreaLights).toBe(4);
  expect(warn.mock.calls.join(' ')).not.toContain('fragment uniform vectors');
  warn.mockRestore();
});

/**
 * **A driver that refuses what the arithmetic passed.** The count is of vectors alone, and a driver has
 * limits it does not admit to; a stage with fewer lamps is a smaller one whatever the limit was, so the
 * renderer asks for less rather than propagate.
 */
test('steps down and builds when the link is refused by a device that reported room', () => {
  const { canvas } = recordingGl({
    fragmentUniformVectors: 4096,
    refuseLink: (fragment) => /#define MAX_LIGHTS 1[0-9]/.test(fragment),
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  const renderer = new Renderer(canvas, resolveRenderQuality({}));

  expect(renderer.shadedLights, 'the refusal was answered with a smaller shader').toBeLessThan(10);
  vi.restoreAllMocks();
});

/**
 * And when there is nothing left to give up, it is a sentence rather than a stack.
 *
 * The report's second ask: a link failure that "would turn this class of failure from a black page
 * into a sentence". A device this small is not one anybody ships to — the point is that the
 * message carries the device's own numbers and the driver's own words, both of which a packaged
 * build with no developer tools cannot otherwise report.
 */
test('says what the device offered when no light budget will link at all', () => {
  const { canvas } = recordingGl({ fragmentUniformVectors: 8, refuseLinkAbove: 8 });
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  expect(() => new Renderer(canvas, resolveRenderQuality({}))).toThrow(
    /reports 8 fragment uniform vectors/,
  );
  expect(() => new Renderer(canvas, resolveRenderQuality({}))).toThrow(
    /MAX_FRAGMENT_UNIFORM_VECTORS/,
  );
  vi.restoreAllMocks();
});

/** A consumer that names its own ceiling gets it, on a device that had room for more. */
test('honours a light budget the consumer asked for', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ maxLights: 6, maxAreaLights: 2 }));

  expect(renderer.shadedLights).toBe(6);
  expect(renderer.shadedAreaLights).toBe(2);
});

/**
 * **A froxel record cannot name a shadow slot the shader does not declare.**
 *
 * The clustered arm reads a light's shadow slot out of the table rather than from the loop counter,
 * so a build with fewer slots than the engine's own budget can be handed one past the end of the
 * shadow arrays — undefined in GLSL, and arriving as a picture rather than an error. The shader
 * guards the read; this is the other half, and the cheaper one: the binner is told what the shader
 * was built at, so the record says "no shadow" instead of pointing somewhere it should not.
 *
 * Read off the table the renderer uploads rather than from a spy, so what is asserted is the bytes
 * the GPU would have been given.
 */
function shadowSlotsInUploadedTable(maxLights: number): number[] {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ clusteredLights: true, maxLights }));
  const environment = createEnvironment({ lightCount: 12 });
  for (let light = 0; light < 12; light++) {
    /* Spread along x and given a radius, so every one of them is a real light to bin. */
    environment.lightPositions[light * 3] = light * 2;
    environment.lightRadii[light] = 4;
  }

  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, environment);

  /* The records' own upload: the table, from its first row. See `refreshLightClusters`. */
  const upload = calls.find(
    (call) => call.name === 'texSubImage2D' && call.args[3] === 0 && call.args.at(-1) === 0,
  );
  const table = upload?.args.at(-2) as Uint32Array | undefined;
  if (table === undefined) throw new Error('the cluster table was never uploaded');
  const slots: number[] = [];
  const asFloat = new Float32Array(1);
  const asUint = new Uint32Array(asFloat.buffer);
  for (let light = 0; light < 12; light++) {
    asUint[0] = table[light * LIGHT_TEXELS * 4 + LIGHT_RECORD.shadowSlot] ?? 0;
    slots.push(asFloat[0] ?? 0);
  }
  return slots;
}

test('gives a clustered light no shadow slot once the shader has stopped declaring one', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const clamped = shadowSlotsInUploadedTable(8);
  vi.restoreAllMocks();

  expect(clamped.slice(0, 8), 'the slots the shader declares are named').toEqual([
    0, 1, 2, 3, 4, 5, 6, 7,
  ]);
  expect(clamped.slice(8), 'and the ones past them are not').toEqual([-1, -1, -1, -1]);
});

test('names every slot where the shader declares them all', () => {
  const roomy = shadowSlotsInUploadedTable(16);
  expect(roomy).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

/**
 * **A pane refracts under order-independent transparency as it does under sorted blending.**
 *
 * The replay passed a pane's refraction along, and the pane still came out flat paint: the copy it
 * reads was taken at the first refracting draw of the replay, and taking it puts the scene's own
 * framebuffer back as the one being drawn into — so that pane went into the scene rather than the
 * transparency buffer. Measured on the refraction rig, 2026-09-19: the boundary behind a clear pane
 * at 6 with sorted blending and at -1, no bars at all, with the effect on. The copy is taken as the
 * replay begins, from the finished opaque frame, as the other backend takes it.
 */
test('replays a refracting pane into the transparency buffers, never into the scene', () => {
  const { gl, canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, orderIndependent: true }),
  );
  const mesh = new Mesh(gl, GEOMETRY);
  renderer.beginFrame([0, 0, 0]);
  renderer.drawMesh(mesh, mat4.create());
  renderer.drawTranslucentMesh(mesh, mat4.create(), 0.5, { refraction: 0.5 });
  const start = calls.length;
  renderer.endFrame();

  const oit = (renderer as unknown as { oit: { accumFbo: unknown; revealFbo: unknown } }).oit;
  let bound: unknown = null;
  let inside = false;
  let astray = 0;
  let replayed = 0;
  for (const call of calls.slice(start)) {
    if (call.name === 'bindFramebuffer' && call.args[0] !== gl.READ_FRAMEBUFFER) {
      bound = call.args[1];
      if (bound === oit.accumFbo) inside = true;
      if (bound === null) inside = false;
    }
    if (inside && call.name === 'drawElements') {
      replayed += 1;
      if (bound !== oit.accumFbo && bound !== oit.revealFbo) astray += 1;
    }
  }
  expect(replayed, 'the pane is replayed into both buffers').toBe(2);
  expect(astray, 'and never into anything else').toBe(0);
});

/*
 * The first of the two passes sums what each pane weighs and the second multiplies by what each lets through, and which it is, the
 * shader is told by one number. Whatever a draw tells its program before it is drawn, that number has to be the pass's: from 4.30.0
 * the plain program was told its dials again for every pane, a weight of nothing among them, and glass came out near white.
 */
test('EVERY PANE OF A REPLAY IS WEIGHED IN THE FIRST PASS AND NOT IN THE SECOND, whichever program draws it', () => {
  for (const leanShaders of [false, true]) {
    const { canvas, calls } = recordingGl({
      extensions: ['EXT_color_buffer_float', 'KHR_parallel_shader_compile'],
      uniforms: ['uWriteMode'],
    });
    const renderer = new Renderer(
      canvas,
      resolveRenderQuality({ screenEffects: true, orderIndependent: true, leanShaders }),
    );
    const mesh = renderer.createMesh(GEOMETRY);
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    const weights: number[] = [];
    for (let frame = 0; frame < 20; frame++) {
      renderer.beginFrame([0, 0, 0]);
      renderer.bindMeshPass(camera, createEnvironment());
      for (const albedo of [null, { roughnessScale: 0.5 }]) {
        renderer.setMaterial(albedo);
        renderer.drawTranslucentMesh(mesh, mat4.create(), 0.5);
      }
      calls.length = 0;
      renderer.endFrame();
      weights.length = 0;
      let program: unknown = null;
      const told = new Map<unknown, number>();
      for (const { name, args } of calls) {
        if (name === 'useProgram') program = args[0];
        if (name === 'uniform3f') told.set(program, args[1] as number);
        if (name === 'drawElements') weights.push(told.get(program) ?? Number.NaN);
      }
    }
    expect(weights, leanShaders ? 'lean ones' : 'the plain one').toEqual([1, 1, 0, 0]);
  }
});

/*
 * A threshold is in scene units and exposure is applied after it, so one fixed at construction is a
 * different brightness on screen at every exposure. The twin of the WebGPU test of the same name.
 */
test('A FRAME MAY MOVE THE BLOOM THRESHOLD, AND IT HOLDS UNTIL MOVED AGAIN', () => {
  const { canvas } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ hdrScene: true, bloom: 1, bloomThreshold: 2 }),
  );
  const run = vi.spyOn(BloomPass.prototype, 'run');
  const frame = (): number | undefined => {
    run.mockClear();
    renderer.beginFrame([0, 0, 0]);
    renderer.endFrame();
    return run.mock.calls[0]?.[3];
  };
  try {
    expect(frame(), "the profile's own, until a frame says otherwise").toBe(2);
    renderer.setBloom(1, 0.25);
    expect(frame()).toBe(0.25);
    renderer.setBloom(0.5);
    expect(frame(), 'a scale alone leaves the threshold where it was').toBe(0.25);
  } finally {
    run.mockRestore();
  }
});

/*
 * **`dispose` deletes every GL object the renderer made.** It was a list written by hand beside a
 * constructor that kept growing, and at the default profile it released three textures of seven,
 * no framebuffer of four, one program short of eleven and no vertex array at all: the scene target
 * and its bloom, three shadow maps, the mirror and the point shadows were never disposed, and a page
 * that swaps renderers leaked every one of them each time. Counted per kind, at two profiles, so
 * the next object added cannot be forgotten the same way.
 */
test('DISPOSE DELETES EVERY GL OBJECT THE RENDERER MADE, at the default profile and a full one', () => {
  const profiles = [
    {},
    {
      reflectionProbeSize: 64,
      hdrScene: true,
      bloom: 0.5,
      ambientOcclusion: 0.5,
      pointShadows: true,
    },
  ];
  for (const profile of profiles) {
    const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
    const renderer = new Renderer(canvas, resolveRenderQuality(profile));
    const before = calls.length;
    renderer.dispose();
    for (const kind of [
      'Program',
      'Texture',
      'Framebuffer',
      'Renderbuffer',
      'Buffer',
      'VertexArray',
    ]) {
      const made = calls.slice(0, before).filter((call) => call.name === `create${kind}`).length;
      const gone = calls.slice(before).filter((call) => call.name === `delete${kind}`).length;
      expect(gone, `${kind}s at ${JSON.stringify(profile)}`).toBe(made);
    }
  }
});

/*
 * **A cutout caster casts through the cutout depth program; an opaque one never does.** Found by
 * a leaf card throwing a solid rectangle: the depth pass had no alpha test, so every cutout cast its
 * whole quad. The program is identified by its fragment source, which reads the cutout map.
 */
test('A CUTOUT CASTER DRAWS ITS SHADOW THROUGH THE CUTOUT PROGRAM, AND AN OPAQUE ONE DOES NOT', () => {
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = renderer.createMesh({
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
    indices: new Uint32Array([0, 1, 2]),
  });
  const leaf = renderer.createSurfaceTexture({ width: 4, height: 4 } as unknown as TexImageSource);

  /* Every program's fragment source, from the shaders the recording saw attached to it. */
  const source = new Map<unknown, string>();
  for (const call of calls)
    if (call.name === 'shaderSource') source.set(call.args[0], String(call.args[1]));
  const fragmentOf = new Map<unknown, string>();
  for (const call of calls) {
    if (call.name !== 'attachShader') continue;
    const text = source.get(call.args[1]) ?? '';
    if (
      text.includes('gl_FragCoord') ||
      text.includes('precision highp float;\nin vec4 vLightPosition')
    ) {
      fragmentOf.set(call.args[0], text);
    }
  }
  /** Draws issued while the bound program was a cutout one, and while it was not. */
  const drawsBy = (from: number) => {
    let cutout = false;
    const tally = { cutout: 0, plain: 0 };
    for (const call of calls.slice(from)) {
      if (call.name === 'useProgram')
        cutout = (fragmentOf.get(call.args[0]) ?? '').includes('uCutoutMap');
      if (call.name === 'drawElements' || call.name === 'drawArrays')
        tally[cutout ? 'cutout' : 'plain']++;
    }
    return tally;
  };

  const light = mat4.create();
  const model = mat4.create();
  let before = calls.length;
  renderer.beginShadowPass(light, 'static');
  renderer.drawShadowCasters((sink) => sink.mesh(mesh, model, { albedo: leaf, cutout: 0.5 }));
  renderer.endShadowPass();
  expect(drawsBy(before)).toEqual({ cutout: 1, plain: 0 });

  before = calls.length;
  renderer.beginShadowPass(light, 'static');
  renderer.drawShadowCasters((sink) => sink.mesh(mesh, model, { albedo: leaf, cutout: 0 }));
  renderer.endShadowPass();
  expect(drawsBy(before)).toEqual({ cutout: 0, plain: 1 });
});

/**
 * A two-sided surface culls nothing, in the colour pass and in the shadow pass alike, and hands
 * culling back after its own draw. WebGL2 toggles it around the draw where the other backend bakes
 * it into a pipeline; the next draw is one-sided far more often than not, and inherits the state.
 */
test('A TWO-SIDED DRAW TURNS CULLING OFF AROUND ITSELF, and a one-sided draw leaves it alone', () => {
  const CULL_FACE = 0x0b44;
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  /* The cull toggles each draw is wrapped in, read back out of the call log. */
  const around = (draw: () => void): string[] => {
    const start = calls.length;
    draw();
    madeBy(renderer);
    return calls
      .slice(start)
      .filter(
        (call) =>
          call.name === 'drawElements' ||
          ((call.name === 'enable' || call.name === 'disable') && call.args[0] === CULL_FACE),
      )
      .map((call) => call.name);
  };

  renderer.beginFrame([0, 0, 0]);
  renderer.setMaterial({ doubleSided: true });
  expect(around(() => renderer.drawMesh(mesh, mat4.create()))).toEqual([
    'disable',
    'drawElements',
    'enable',
  ]);
  renderer.setMaterial({});
  expect(around(() => renderer.drawMesh(mesh, mat4.create()))).toEqual(['drawElements']);

  renderer.beginShadowPass(mat4.create(), 'static');
  expect(
    around(() =>
      renderer.drawShadowCasters((sink) => sink.mesh(mesh, mat4.create(), { doubleSided: true })),
    ),
  ).toEqual(['disable', 'drawElements', 'enable']);
  expect(
    around(() => renderer.drawShadowCasters((sink) => sink.mesh(mesh, mat4.create(), {}))),
  ).toEqual(['drawElements']);
  renderer.endShadowPass();
});

/**
 * Eye adaptation on this backend: metered in the composite when asked, easing frame to frame, and
 * snapped by a cut. The harness names no uniform, so the blend is read where it is written: the
 * first float uploaded after the adaptation's one-texel viewport.
 */
test('EYE ADAPTATION METERS THE SCENE WHEN ASKED, eases frame to frame, and a cut snaps it', () => {
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, hdrScene: true }),
  );
  const frame = (): { name: string; args: unknown[] }[] => {
    const start = calls.length;
    renderer.beginFrame([0, 0, 0]);
    renderer.endFrame();
    return calls.slice(start);
  };
  const blendOf = (frameCalls: { name: string; args: unknown[] }[]): unknown => {
    const at = frameCalls.findIndex(
      (call) => call.name === 'viewport' && call.args[2] === 1 && call.args[3] === 1,
    );
    if (at < 0) return undefined;
    return frameCalls.slice(at).find((call) => call.name === 'uniform1f')?.args[1];
  };

  expect(blendOf(frame()), 'nothing is metered until it is asked for').toBeUndefined();
  renderer.setAutoExposure(1, 1 / 60);
  expect(blendOf(frame()), 'nothing held yet: the first frame snaps').toBe(1);
  /* 1 - e^(-1.5 / 60) = 0.024690. */
  expect(blendOf(frame())).toBeCloseTo(0.02469, 5);
  renderer.cameraCut();
  expect(blendOf(frame()), 'a cut is a new shot, metered afresh').toBe(1);
  renderer.setAutoExposure(0, 1 / 60);
  expect(blendOf(frame())).toBeUndefined();
});

/**
 * Local exposure on this backend: its grid is drawn beside the meter when asked, and the eye's held
 * brightness is kept whether or not the frame as a whole adapts, because each region is moved
 * relative to it. The grid is found by its viewport: a block of tiles a band and one of means.
 */
test('LOCAL EXPOSURE DRAWS ITS GRID WHEN ASKED, with or without the eye adapting', () => {
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, hdrScene: true }),
  );
  const viewports = (): string[] => {
    const start = calls.length;
    renderer.beginFrame([0, 0, 0]);
    renderer.endFrame();
    return calls
      .slice(start)
      .filter((call) => call.name === 'viewport')
      .map((call) => `${String(call.args[2])}x${String(call.args[3])}`);
  };

  expect(viewports(), 'nothing is measured until it is asked for').not.toContain('352x32');
  renderer.setLocalExposure(0.5);
  const on = viewports();
  expect(on, 'the grid, 32 tiles by 11 blocks').toContain('352x32');
  expect(on, 'and the held brightness it is relative to').toContain('1x1');
  renderer.setLocalExposure(0);
  expect(viewports()).not.toContain('352x32');
});

/**
 * **The peel is sampled where a pass filled it, not wherever the map exists**, which is the rule
 * the other backend has held since its peel landed and this one did not.
 *
 * The map existing was taken to be enough because a GL texture was thought to be born reading as
 * the far plane. It is born zeroed, and a zero is an occluder at the light: a scene that allocates a
 * second depth layer and never peels it had no sun at all under ANGLE's GL backend while the other
 * backend, sampling nothing, drew it lit. Both backends now decide the same way, and a scene that
 * stops peeling stops paying for the fetch the same frame.
 */
test('A SHADOW LAYER IS SAMPLED ONLY WHERE A PASS FILLED IT, as on the other backend', () => {
  const { canvas, calls } = recordingGl({
    extensions: ['EXT_color_buffer_float'],
    uniforms: ['uSunLayers'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ directionalShadowDepthLayers: 2 }));
  const env = createEnvironment();
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const layersRead = (layers: readonly ('static' | 'static-peel' | 'dynamic')[]): unknown => {
    for (const layer of layers) {
      renderer.beginShadowPass(mat4.create(), layer);
      renderer.endShadowPass();
    }
    const start = calls.length;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    const uploads = calls
      .slice(start)
      .filter(
        (call) =>
          call.name === 'uniform1i' &&
          (call.args[0] as { name?: string } | null)?.name === 'uSunLayers',
      );
    expect(uploads.length, 'the lit programs are told').toBeGreaterThan(0);
    return uploads.at(-1)?.args[1];
  };

  expect(layersRead(['static']), 'a frame that drew only the first layer').toBe(0);
  expect(layersRead(['static', 'static-peel']), 'the peel, and nothing that moves').toBe(1);
  expect(layersRead(['static', 'static-peel', 'dynamic']), 'the movers after the peel').toBe(3);
  /* What the movers' pass drew stays in its map, so it goes on being read until it is drawn again. */
  expect(layersRead(['static']), 'the next frame that does not peel').toBe(2);
});

/**
 * **A fragment stage doing thirty-two-bit integer work says so, because GLSL ES does not.**
 *
 * The fragment language's default precision for `int` and `uint` is mediump, and `precision
 * highp float` says nothing about either. Mediump promises sixteen bits, and a driver that
 * actually computes in sixteen bits is entitled to: Mesa's does, and so ANGLE's GL backend on
 * Linux does, and so do the phones that run mediump at half width. Measured there against ANGLE on
 * Vulkan, which ignores the qualifier: the Hammersley radical inverse came back 0 for every sample,
 * so every cosine sample of a probe's diffuse level collapsed onto its normal; and the clustered
 * lights, decoded from `uintBitsToFloat` of texels that arrive as `uvec4`, lit nothing at all — a
 * courtyard of braziers at night with no firelight on a single stone.
 *
 * So any fragment source using an unsigned type, a shift, a bitwise operator, a bit cast or an
 * integer sampler must declare `precision highp int`, read off every program this backend builds
 * at a profile that builds nearly all of them.
 */
test('EVERY FRAGMENT STAGE DOING BIT ARITHMETIC DECLARES HIGHP INT, or a sixteen-bit driver truncates it', () => {
  const recording = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    recording.canvas,
    resolveRenderQuality({
      reflectionProbeSize: 64,
      environmentPrefilter: true,
      hdrScene: true,
      screenEffects: true,
      bloom: 0.5,
      ambientOcclusion: 0.5,
      pointShadows: true,
      clusteredLights: true,
      globalMediumSteps: 16,
    }),
  );
  /* The probe prefilter is built with the grid, and the medium with its first frame of air. */
  renderer.setProbeGrid({ origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 1, 1] });
  renderer.setGlobalMedium(0.05);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  renderer.endFrame();
  /* Without the comments, whose prose is full of carets and bars that are not operators. */
  const fragments = recording.calls
    .filter((call) => call.name === 'shaderSource')
    .map((call) => String(call.args[1]))
    .filter((source) => !/gl_Position\s*=/.test(source))
    .map((source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''));
  const integerWork =
    /\buint\b|\buvec[234]\b|\b[iu]sampler\w*|<<|>>|BitsTo(?:Float|Int|Uint)\b|[^&]&[^&=]|[^|]\|[^|=]|\^/;
  const offenders = fragments
    .filter((source) => integerWork.test(source) && !source.includes('precision highp int;'))
    .map((source) => /void main\(\)[\s\S]{0,120}/.exec(source)?.[0].replace(/\s+/g, ' ') ?? '');
  expect(fragments.length, 'the programs were recorded').toBeGreaterThan(10);
  expect(offenders).toEqual([]);
});

/*
 * **A pane drawn into a probe's face takes no copy of the frame.** The copy is of the frame being
 * drawn to the screen, not of the face, so a pane showing it would show the wrong picture — and
 * taking it rebound the scene's framebuffer in the middle of the bake, which broke the whole frame
 * on the first scene to put glass in front of its probes. WebGPU has refused here since refraction
 * existed (`takeRefractSnapshot`); this backend now makes the same decision.
 */
test('A PANE IN A PROBE FACE TAKES NO COPY OF THE FRAME, and the same pane outside the bake does', () => {
  const { gl, canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, reflectionProbeSize: 64 }),
  );
  const mesh = new Mesh(gl, GEOMETRY);
  const glass = { glass: { transmission: 0.9, frost: 0.5 } };
  const COLOR_BUFFER_BIT = 0x4000;
  const copies = (from: number): number =>
    calls
      .slice(from)
      .filter((call) => call.name === 'blitFramebuffer' && call.args[8] === COLOR_BUFFER_BIT)
      .length;

  renderer.beginFrame([0, 0, 0]);
  const baking = calls.length;
  const baked = renderer.bakeReflectionProbe([0, 1, 0], [0, 0, 0], () => {
    renderer.drawTranslucentMesh(mesh, mat4.create(), 1, glass);
  });
  expect(baked, 'the bake must have run, or this asserts nothing').toBe(true);
  expect(copies(baking), 'no copy inside the bake').toBe(0);

  const framing = calls.length;
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1, glass);
  expect(copies(framing), 'the control: a pane in the frame takes one').toBe(1);
});

/*
 * **A double-sided material is drawn from both sides whichever path draws it.** The mesh paths
 * switched culling off for one and the instanced path did not, so every double-sided part the file
 * places many times — a lantern's panes, one quad drawn four times — lost its far side on this
 * backend alone, since WebGPU's pipeline culls by the same flag for both. The pane behind a
 * lantern's open bottom was simply absent here and drawn there.
 */
test('A DOUBLE-SIDED MATERIAL DRAWS BOTH SIDES OF AN INSTANCED BATCH, as it does of a mesh', () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, GEOMETRY);
  const batch = renderer.createInstanced(mesh, 4);
  const data = createMeshInstances(4);
  data.count = 4;
  renderer.uploadInstanced(batch, data);
  const CULL_FACE = 0x0b44;
  /** Whether culling was off at the moment the draw named by `name` was issued. */
  const drewUnculled = (from: number, name: string): boolean => {
    let culled = true;
    for (const call of calls.slice(from)) {
      if (call.args[0] === CULL_FACE && call.name === 'disable') culled = false;
      if (call.args[0] === CULL_FACE && call.name === 'enable') culled = true;
      if (call.name === name) return !culled;
    }
    throw new Error(`no ${name} was issued, so this asserts nothing`);
  };

  renderer.beginFrame([0, 0, 0]);
  renderer.setMaterial({ doubleSided: true });
  const meshAt = calls.length;
  renderer.drawMesh(mesh, mat4.create());
  madeBy(renderer);
  expect(drewUnculled(meshAt, 'drawElements'), 'the control: a mesh').toBe(true);

  const batchAt = calls.length;
  renderer.drawInstanced(batch, data);
  expect(drewUnculled(batchAt, 'drawElementsInstanced'), 'an instanced batch').toBe(true);

  const glassAt = calls.length;
  renderer.drawTranslucentInstanced(batch, data, 1);
  expect(drewUnculled(glassAt, 'drawElementsInstanced'), 'and a blended one').toBe(true);
});

/* What lets `gpuTimer.poll()` answer by itself: the timer is told of every frame. See `FrameBrackets`. */
test('TELLS ITS TIMER WHERE A FRAME BEGINS AND ENDS, so a caller may only poll', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ gpuTiming: true }));
  const told: string[] = [];
  vi.spyOn(renderer.gpuTimer, 'drawing').mockImplementation(() => void told.push('began'));
  vi.spyOn(renderer.gpuTimer, 'drawn').mockImplementation(() => void told.push('ended'));
  renderer.beginFrame([0, 0, 0]);
  told.push('drew');
  renderer.endFrame();
  expect(told).toEqual(['began', 'drew', 'ended']);
});

/*
 * **A batch whose instances never reached the device draws nothing, and nothing anywhere is wrong**: its buffer is noughts, or
 * a culled one has no box to be seen in. Its own data is full, so whoever reads the code sees a batch that draws.
 */
test('A BATCH THAT WAS NEVER GIVEN ITS INSTANCES SAYS SO ONCE, and one that was given none does not', () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { gl, canvas } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  /* A context with nothing of its own says what it lacks as a renderer is made on it. */
  warned.mockClear();
  const one = createMeshInstances(2);
  one.count = 1;
  one.models.set(mat4.create());
  const make = () => renderer.createInstanced(new Mesh(gl, GEOMETRY), 2, { cull: true });
  const [forgotten, other, none] = [make(), make(), make()] as const;
  /* What a pool that has run dry is: placements that nobody counts any more. */
  const dry = createMeshInstances(2);
  dry.models.set(mat4.create());
  renderer.uploadInstanced(none, dry);
  for (let i = 0; i < 2; i += 1) {
    renderer.beginFrame([0, 0, 0]);
    renderer.drawInstanced(forgotten, one);
    renderer.drawTranslucentInstanced(other, one, 0.5);
    renderer.drawInstanced(none, dry);
  }
  const said = warned.mock.calls.map(([text]) => String(text));
  warned.mockRestore();
  expect(said).toHaveLength(2);
  for (const text of said) expect(text).toContain('uploadInstanced');
});

/*
 * **A see-through batch takes a material of its own, as a see-through mesh does.** Both backends
 * count material changes by one rule (`materialChanges.ts`), and a draw that refracts or is glass
 * differs from the pass. The instanced path here still said an instanced draw does not refract after
 * it had learned to, so a batch of panes was one material change on WebGPU and none here.
 */
test('A GLASS BATCH COUNTS ITS MATERIAL CHANGE AS A GLASS MESH DOES', () => {
  const { gl, canvas } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: true }));
  const mesh = new Mesh(gl, GEOMETRY);
  const batch = renderer.createInstanced(mesh, 4);
  const data = createMeshInstances(4);
  data.count = 4;
  renderer.uploadInstanced(batch, data);
  const glass = { glass: { transmission: 0.9, frost: 0.5 } };
  const materials = (): number =>
    renderer.frameBudget.lines.find((line) => line.name === 'materials')?.used ?? -1;

  renderer.beginFrame([0, 0, 0]);
  renderer.drawMesh(mesh, mat4.create());
  const before = materials();
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1, glass);
  const forMesh = materials() - before;
  expect(forMesh, 'the control: a glass mesh takes one').toBeGreaterThan(0);

  /* An ordinary draw first, so the batch starts from an open material as the mesh did: the glass
     mesh leaves the material dirty behind it, and a batch drawn straight after takes one anyway. */
  renderer.drawMesh(mesh, mat4.create());
  const between = materials();
  renderer.drawTranslucentInstanced(batch, data, 1, glass);
  expect(materials() - between, 'and a glass batch takes the same').toBe(forMesh);
});

/*
 * **A glass caster is kept aside, and only when glass shadows are on.** It never reaches the opaque
 * depth — Glass A's rule — and since Glass B it waits in a list for the passes that draw where the
 * nearest pane is and what the panes let through. With the option off it is dropped, exactly as
 * before glass shadows existed.
 */
test('A GLASS CASTER IS KEPT ASIDE FOR ITS OWN PASSES, and dropped when glass shadows are off', () => {
  for (const glassShadows of ['full', 'off'] as const) {
    const { canvas, calls } = recordingGl();
    const renderer = new Renderer(canvas, resolveRenderQuality({ glassShadows }));
    const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
    const mesh = new Mesh(gl, GEOMETRY);
    renderer.beginShadowPass(mat4.create(), 'static');
    const before = calls.length;
    renderer.drawShadowCasters((sink) => {
      sink.mesh(mesh, mat4.create());
      sink.mesh(mesh, mat4.create(), { glass: { transmission: 0.9, frost: 0.5 } });
    });
    const draws = calls.slice(before).filter((call) => call.name === 'drawElements').length;
    expect(draws, `${glassShadows}: the opaque caster alone reaches the depth`).toBe(1);
    const kept = (renderer as unknown as { glassCasters: { count: number } }).glassCasters;
    expect(kept.count, `${glassShadows}: what is kept aside`).toBe(glassShadows === 'off' ? 0 : 1);
    renderer.endShadowPass();
  }
});

/*
 * **The lit program reads glass once a pane is offered, and not before.** The lookups cost the lit
 * pass its registers on every surface whether or not anything is glass — 0.42 ms at 720p on the
 * courtyard at night — and every scene paid for them from 4.5.0. So the program is built without
 * them, and the frame after a shadow pass is first offered a pane rebuilds it with them. With glass
 * shadows off no pane is kept, and nothing is rebuilt.
 */
test('THE LIT PROGRAM READS GLASS ONCE A PANE IS OFFERED, and never with glass shadows off', () => {
  for (const glassShadows of ['full', 'half', 'off'] as const) {
    const { canvas, calls } = recordingGl();
    const renderer = new Renderer(canvas, resolveRenderQuality({ glassShadows }));
    const litSources = (from: number): string[] =>
      calls
        .slice(from)
        .filter((call) => call.name === 'shaderSource')
        .map((call) => String(call.args[1]))
        .filter((source) => source.includes('vec3 sunGlassTint('));
    const built = litSources(0);
    expect(built.length, `${glassShadows}: the lit program was compiled`).toBeGreaterThan(0);
    for (const source of built) {
      expect(source, `${glassShadows}: before any pane`).toContain(
        'const bool GLASS_SHADOWS = false;',
      );
    }

    const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
    const mesh = new Mesh(gl, GEOMETRY);
    renderer.beginShadowPass(mat4.create(), 'static');
    renderer.drawShadowCasters((sink) => {
      sink.mesh(mesh, mat4.create(), { glass: { transmission: 0.9, frost: 0.5 } });
    });
    renderer.endShadowPass();
    const before = calls.length;
    renderer.beginFrame([0, 0, 0]);
    const rebuilt = litSources(before);
    if (glassShadows === 'off') {
      expect(rebuilt, 'nothing rebuilt with glass shadows off').toEqual([]);
      continue;
    }
    expect(rebuilt.length, `${glassShadows}: rebuilt at the next frame`).toBe(built.length);
    for (const source of rebuilt) {
      expect(source, glassShadows).toContain('const bool GLASS_SHADOWS = true;');
    }
  }
});

/*
 * **The sun draws its glass twice once its opaque casters are in**: into a glass depth layer, where
 * the nearest pane is, and into a tint layer, what the panes let through, multiplied and with no
 * depth test so every pane on a ray counts. The first glass the sun is offered grows its array by
 * the two glass layers and carries the maps it already holds across, so the static map the consumer
 * baked survives without being baked again.
 */
test('THE SUN DRAWS ITS GLASS TWICE, and the first glass grows its array without losing a map', () => {
  const DST_COLOR = 0x0306;
  const DST_ALPHA = 0x0304;
  const ZERO = 0;
  const DEPTH_TEST = 0x0b71;
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ directionalShadowDepthLayers: 2 }));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  const pane = {
    glass: { transmission: 0.9, frost: 0.5, tint: [1, 0.5, 0.25] as [number, number, number] },
  };
  const frame = (): ReturnType<typeof calls.slice> => {
    renderer.beginShadowPass(mat4.create(), 'static');
    renderer.drawShadowCasters((sink) => {
      sink.mesh(mesh, mat4.create());
      sink.mesh(mesh, mat4.create(), pane);
    });
    const at = calls.length;
    renderer.endShadowPass();
    return calls.slice(at);
  };

  const first = frame();
  const grown = first.filter(
    (call) => call.name === 'texStorage3D' && call.args[2] === gl.DEPTH_COMPONENT24,
  );
  expect(
    grown.map((call) => call.args[5]),
    'static, moving, peel, then two glass layers',
  ).toEqual([5]);
  const carried = first.filter(
    (call) => call.name === 'blitFramebuffer' && call.args[8] === gl.DEPTH_BUFFER_BIT,
  );
  expect(carried.length, 'every map already held is carried across').toBe(3);
  expect(
    first.filter((call) => call.name === 'drawElements').length,
    'one glass depth draw and one tint draw; the opaque caster is not drawn again',
  ).toBe(2);
  /* The tint's own state: a multiplying blend, no depth test, a white clear. */
  expect(
    first.some(
      (call) =>
        call.name === 'blendFuncSeparate' &&
        call.args[0] === DST_COLOR &&
        call.args[1] === ZERO &&
        call.args[2] === DST_ALPHA &&
        call.args[3] === ZERO,
    ),
  ).toBe(true);
  expect(first.some((call) => call.name === 'disable' && call.args[0] === DEPTH_TEST)).toBe(true);
  expect(first.some((call) => call.name === 'clearBufferfv')).toBe(true);

  const second = frame();
  expect(
    second.filter((call) => call.name === 'texStorage3D').length,
    'a second frame allocates nothing',
  ).toBe(0);
});

/*
 * **A lamp draws its glass into its own layers, and the lit pass is told where they are.** The first
 * face to offer glass interleaves the array — light L's depth at 2L, its glass at 2L + 1 — and every
 * index the lit pass is handed moves with it, or each light would read its neighbour's glass as its
 * own depth.
 */
test('A LAMP DRAWS ITS GLASS INTO ITS OWN LAYERS, and the lit pass reads the interleaved index', () => {
  const DST_COLOR = 0x0306;
  const { canvas, calls } = recordingGl({ uniforms: ['uPointShadowLayer[0]'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ pointShadowFacesPerFrame: 6 }));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  const light = {
    x: 0,
    y: 2,
    z: 0,
    radius: 8,
    shadowNear: 0.25,
    sourceRadius: 0.05,
    castsShadow: true,
  };
  const pane = {
    glass: { transmission: 0.9, frost: 0.5, tint: [1, 0.5, 0.25] as [number, number, number] },
  };
  renderer.prepareStaticPointShadows([light]);
  const n = (renderer as unknown as { pointShadowArray: { layers: number } }).pointShadowArray
    .layers;
  calls.length = 0;
  renderer.updatePointShadows(
    [light],
    new Int32Array([0]),
    1,
    50,
    50,
    50,
    1 / 60,
    (sink) => {
      sink.mesh(mesh, mat4.create());
      sink.mesh(mesh, mat4.create(), pane);
    },
    () => undefined,
  );
  const depth = calls.filter(
    (c) => c.name === 'texStorage3D' && c.args[2] === gl.DEPTH_COMPONENT24,
  );
  expect(
    depth.map((c) => c.args[5]),
    'interleaved, once',
  ).toEqual([2 * n]);
  const tint = calls.filter((c) => c.name === 'texStorage3D' && c.args[2] === gl.RGBA8);
  expect(
    tint.map((c) => c.args.slice(3)),
    'a tint layer a light',
  ).toEqual([[1024, 1024, n]]);
  expect(
    calls.filter((c) => c.name === 'blendFuncSeparate' && c.args[0] === DST_COLOR).length,
    'six faces multiplied their glass',
  ).toBe(6);

  calls.length = 0;
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(new Camera(), createEnvironment());
  /* As the lit programs are told it: in the lamps' block, an int at the head of each lamp's row. */
  const { lights, flatFragSource } = renderer as unknown as {
    lights: LightBlock;
    flatFragSource: string;
  };
  const { row, length } = lightBlockLayout(flatFragSource).get('uPointShadowLayer') ?? {
    row: 0,
    length: 0,
  };
  const layers = Array.from({ length }, (_, i) => lights.ints[(row + i) * 4] as number);
  const pool = (
    renderer as unknown as { pointShadows: { mapForLight(i: number): { layer: number } } }
  ).pointShadows;
  expect(layers[0], 'the light at twice its own layer').toBe(2 * pool.mapForLight(0).layer);
  expect(
    layers.slice(1).every((l) => l === -1),
    'and nothing else',
  ).toBe(true);
  const live = (renderer as unknown as { resolvedPointShadows: { liveLayers: Int32Array } })
    .resolvedPointShadows.liveLayers;
  expect(
    [...live].every((l) => l === -1 || l % 2 === 0),
    'live maps at even layers too',
  ).toBe(true);
});

/*
 * **Every pane on a ray counts once, whichever way it faces**: the tint culls nothing, for the sun
 * as for a lamp, because a light crosses a pane from either side and a closed glass object has two
 * surfaces on a ray. It culled back faces for the sun, which counted one side of a closed pane.
 */
test('EVERY PANE ON A RAY COUNTS, WHICHEVER WAY IT FACES: the sun s tint culls nothing', () => {
  const CULL_FACE = 0x0b44;
  const DST_COLOR = 0x0306;
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  renderer.beginShadowPass(mat4.create(), 'static');
  renderer.drawShadowCasters((sink) => {
    sink.mesh(mesh, mat4.create(), { glass: { transmission: 0.9, frost: 0 } });
  });
  calls.length = 0;
  renderer.endShadowPass();
  const tintState = calls.findIndex(
    (c) => c.name === 'blendFuncSeparate' && c.args[0] === DST_COLOR,
  );
  expect(tintState).toBeGreaterThanOrEqual(0);
  const draw = calls.findIndex((c, i) => i > tintState && c.name === 'drawElements');
  const culling = calls
    .slice(0, draw)
    .filter((c) => (c.name === 'enable' || c.name === 'disable') && c.args[0] === CULL_FACE)
    .at(-1);
  expect(culling?.name, 'culling is off when the pane is drawn into the tint').toBe('disable');
});

/**
 * **A material setter reaches every flat program, not only the plain one.**
 *
 * An instanced draw and a skinned one each run a program of their own, and material state has to
 * be in all of them — `setMaterial` has written every flat program since skinning landed, for that
 * reason. The scalar setters beside it wrote the plain program alone, so on this backend an
 * instanced batch drew with the pass defaults whatever the caller set: grain full, no reflection,
 * no relief. The other backend keeps material state in one block every variant reads, so the two
 * disagreed about every batch that asked for any of it, and nothing failed.
 *
 * Counted by which programs each uniform was written into, walked off the recording.
 */
test('A MATERIAL SETTER REACHES EVERY FLAT PROGRAM, so an instanced batch wears what its caller set', () => {
  /* The reflectivity and gain share `uEnvironmentDials`, relief's two numbers `uRelief`, and the
     emissive gain `uEmission`: one row each where each was a row of its own. */
  const names = [
    'uEnvironmentDials',
    'uGrain',
    'uRelief',
    'uTextureRelief',
    'uEmission',
    'uWriteMode',
    'uAmbientSH[0]',
  ];
  const { canvas, calls } = recordingGl({ uniforms: names });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const batch = renderer.createInstanced(new Mesh(gl, GEOMETRY), 1);
  const placed = createMeshInstances(1);
  placed.count = 1;
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  renderer.uploadInstanced(batch, placed);
  /* Drawn once, so it knows the pass and only the setters below are news to it. */
  renderer.drawInstanced(batch, placed);
  calls.length = 0;

  renderer.setSurfaceReflectivity(0.5);
  renderer.setEnvironmentGain(2);
  renderer.setSurfaceGrain(0.25);
  renderer.setSurfaceRelief(0.5, 30);
  renderer.setSurfaceTextureRelief(1.5);
  renderer.setEmissiveGain(3);
  renderer.setDitherFade(0.4);
  renderer.setDitherOpacity(true);
  renderer.setAmbientSH(new Array(27).fill(0.1));
  /* The plain program is told at once; the batch's when it next draws, and once for all nine. */
  const told = calls.length;
  renderer.drawInstanced(batch, placed);
  const writes = (from: number, to: number): number =>
    calls
      .slice(from, to)
      .filter((c) => (c.args[0] as { name?: string } | null)?.name === 'uEnvironmentDials').length;
  expect(writes(told, calls.length), 'and told each once, however often it was turned').toBe(1);
  const settled = calls.length;
  renderer.drawInstanced(batch, placed);
  expect(writes(settled, calls.length), 'and of nothing where nothing was said').toBe(0);

  const programsBy = new Map<string, Set<unknown>>();
  let current: unknown = null;
  for (const call of calls) {
    if (call.name === 'useProgram') current = call.args[0];
    if (
      !['uniform1f', 'uniform2f', 'uniform3f', 'uniform2fv', 'uniform3fv', 'uniform4fv'].includes(
        call.name,
      )
    ) {
      continue;
    }
    const name = (call.args[0] as { name?: string } | null)?.name ?? '';
    const seen = programsBy.get(name) ?? new Set<unknown>();
    seen.add(current);
    programsBy.set(name, seen);
  }
  for (const name of names) {
    expect(programsBy.get(name)?.size ?? 0, `${name} is written into both flat programs`).toBe(2);
  }
});

/**
 * **A model's program can compile without holding the frame.** Where draws skip a compile and the
 * context offers `KHR_parallel_shader_compile`, a skin draw starts its program and is left out
 * while the driver says it is compiling; once it says done, the next draw adopts it and draws; and
 * `ready()` finishes what is started, as a loading screen awaits it. Where draws wait, the first
 * draw compiles and draws. Counted in `drawElements`.
 */
test('LEAVES OUT A DRAW WHOSE MODEL PROGRAM IS COMPILING WHERE DRAWS SKIP, AND DRAWS IT ONCE IT IS DONE', async () => {
  for (const pipelineCompile of ['wait', 'skip'] as const) {
    const compiling = { done: false };
    const { gl, canvas, calls } = recordingGl({
      extensions: ['KHR_parallel_shader_compile'],
      compiling,
    });
    const renderer = new Renderer(canvas, resolveRenderQuality({ pipelineCompile }));
    const mesh = new Mesh(gl, GEOMETRY);
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    const draw = (): number => {
      calls.length = 0;
      renderer.beginFrame([0, 0, 0]);
      renderer.bindMeshPass(camera, createEnvironment());
      renderer.setMaterial({ model: skinModel() });
      renderer.drawMesh(mesh, mat4.create());
      renderer.setMaterial(null);
      return calls.filter((call) => call.name === 'drawElements').length;
    };
    const drawn = [draw(), draw()];
    compiling.done = true;
    drawn.push(draw());
    expect(drawn, pipelineCompile).toEqual(pipelineCompile === 'wait' ? [1, 1, 1] : [0, 0, 1]);
  }
  /*
   * And `ready()` waits for a started program without holding the thread: pending while the driver
   * says it is compiling, adopted once it says done.
   */
  const driver = { done: false };
  const { gl, canvas, calls } = recordingGl({
    extensions: ['KHR_parallel_shader_compile'],
    compiling: driver,
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ pipelineCompile: 'skip' }));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  renderer.setMaterial({ model: skinModel() });
  renderer.drawMesh(mesh, mat4.create());
  let settled = false;
  const ready = renderer.ready().then(() => {
    settled = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(settled, 'still compiling').toBe(false);
  driver.done = true;
  await ready;
  calls.length = 0;
  renderer.drawMesh(mesh, mat4.create());
  expect(calls.filter((call) => call.name === 'drawElements').length).toBe(1);
});

/*
 * Mesa's driver for Intel's cards lets what a large program spilled show in the picture of the next, and stops where the joints a
 * skinned mesh stands by are sent once more. So they are, after a program that is not a lean one, and on that driver alone.
 */
test('THE JOINTS ARE SENT AGAIN AFTER A PROGRAM THAT SPILLS, on the driver that lets it show and no other', () => {
  const sentAgain = (part: string, isPosed = true): number => {
    const { canvas, calls } = recordingGl({ part });
    const renderer = new Renderer(canvas, resolveRenderQuality({}));
    const mesh = renderer.createMesh({
      ...GEOMETRY,
      joints: new Float32Array(12),
      weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    });
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    const palette = new Float32Array(mat4.create());
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.setSkinPalette(palette);
    /* Its caller's array, which holds the next one's joints by the time this one is drawn. */
    palette[12] = 99;
    renderer.setMaterial({ model: skinModel() });
    renderer.drawMesh(mesh, mat4.create());
    calls.length = 0;
    renderer.setMaterial(null);
    if (!isPosed) renderer.setSkinPalette(null);
    renderer.drawMesh(isPosed ? mesh : renderer.createMesh(GEOMETRY), mat4.create());
    /* What stands by no joints may be held back until something else is drawn. */
    renderer.endFrame();
    const sent = calls.filter(({ name, args }) => name === 'texSubImage2D' && args[5] === 1);
    for (const { args } of sent) expect((args[8] as Float32Array)[12], 'as they were').toBe(0);
    return sent.length;
  };
  const lets =
    'ANGLE (Intel, Vulkan 1.4.354 (Intel(R) Iris(R) Xe Graphics (RPL-U) (0x0000A7A1)), Intel open-source Mesa driver)';
  expect(sentAgain(lets)).toBe(1);
  expect(sentAgain(lets, false), 'and before a mesh that has no joints').toBe(1);
  expect(sentAgain('ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (TGL GT2), OpenGL 4.6)')).toBe(
    1,
  );
  expect(sentAgain('ANGLE (AMD, Mesa AMD Radeon RX 9070 XT (radeonsi), OpenGL 4.6)')).toBe(0);
  expect(sentAgain('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0)')).toBe(0);
});

/* `registers.ts` says which: a surface that lets light through has more to it than the card has registers for. */
test('AND AFTER A LEAN ONE ONLY WHERE THAT SPILLS TOO', () => {
  const sentAfter = (transmission: number): number => {
    const { canvas, calls } = recordingGl({
      part: 'ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (TGL GT2), OpenGL 4.6)',
      extensions: ['KHR_parallel_shader_compile'],
    });
    const renderer = new Renderer(canvas, resolveRenderQuality({}));
    const mesh = renderer.createMesh({
      ...GEOMETRY,
      joints: new Float32Array(12),
      weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    });
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    const env = createEnvironment({ lightCount: 1 });
    for (let frame = 0; frame < 40; frame++) {
      calls.length = 0;
      renderer.beginFrame([0, 0, 0]);
      renderer.bindMeshPass(camera, env);
      renderer.setSkinPalette(new Float32Array(mat4.create()));
      renderer.setMaterial({ diffuseTransmission: transmission });
      renderer.drawMesh(mesh, mat4.create());
      renderer.drawMesh(mesh, mat4.create());
      renderer.endFrame();
    }
    return calls.filter(({ name, args }) => name === 'texSubImage2D' && args[5] === 1).length;
  };
  expect(sentAfter(0.5) - sentAfter(0), 'after each of the two').toBe(2);
});

/* As its twin on WebGPU: from inside a beam its far side is all that is drawn, and that is behind whoever stands in it. */
test('A BEAM SEEN FROM INSIDE LIES OVER WHOEVER STANDS IN IT, as it does from outside', () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: true }));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const tested = (z: number): boolean => {
    camera.position[0] = camera.position[1] = 0;
    camera.position[2] = z;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    calls.length = 0;
    renderer.drawLightVolume(mesh, mat4.create(), camera, 1, 10, 0.5);
    let on = true;
    for (const { name, args } of calls) {
      if (args[0] === gl.DEPTH_TEST && (name === 'enable' || name === 'disable'))
        on = name === 'enable';
      if (name === 'drawElements') break;
    }
    const after = calls.filter(({ args }) => args[0] === gl.DEPTH_TEST).at(-1)?.name;
    expect(after === undefined || after === 'enable', 'and left as it was').toBe(true);
    renderer.endFrame();
    return on;
  };
  expect(tested(5), 'the clamp alone, from inside').toBe(false);
  expect(tested(-20)).toBe(true);
});

/*
 * What a run of beams is kept in holds their light before it is graded, where the dim edge of one is a few of 255 steps and
 * the grade makes them bands. Whether the frame keeps more than those is another question.
 */
test('BEAMS AT HALF SIZE ARE KEPT IN HALF FLOATS WHEREVER THE CARD CAN, whatever the frame is', () => {
  for (const [extensions, format] of [
    [['EXT_color_buffer_float'], 'RGBA16F'],
    [[], 'RGBA8'],
  ] as const) {
    const { gl, canvas, calls } = recordingGl({ extensions: [...extensions] });
    const renderer = new Renderer(
      canvas,
      resolveRenderQuality({ screenEffects: true, lightVolumeHalfResolution: true }),
    );
    const mesh = new Mesh(gl, GEOMETRY);
    const camera = new Camera();
    camera.position[2] = -20;
    camera.updateMatrices(16 / 9);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    calls.length = 0;
    renderer.drawLightVolume(mesh, mat4.create(), camera, 1, 10, 0.5);
    const made = calls.filter(({ name }) => name === 'texImage2D').map(({ args }) => args[2]);
    expect(made, format).toContain(gl[format]);
  }
});

/*
 * A program that is not pointed at the lamps' block reads one that has no buffer, and the device refuses the draw: skin, hair
 * and a surface of the caller's own went missing from the first rain on, and from any change of quality.
 */
test('A LIT PROGRAM MADE AGAIN IS POINTED AT THE LAMPS, whatever its surface is', () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const attached = new Set<unknown>();
  const frame = (): number => {
    calls.length = 0;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    for (const model of [skinModel(), hairModel(), null]) {
      renderer.setMaterial(model === null ? null : { model });
      renderer.drawMesh(mesh, mat4.create());
    }
    renderer.endFrame();
    let current: unknown = null;
    const lit = new Set<unknown>();
    for (const { name, args } of calls) {
      if (name === 'uniformBlockBinding') attached.add(args[0]);
      if (name === 'useProgram') current = args[0];
      if (name !== 'drawElements') continue;
      lit.add(current);
      expect(attached.has(current), 'a draw whose lamps are nowhere').toBe(true);
    }
    return lit.size;
  };
  for (const { name, args } of calls) if (name === 'uniformBlockBinding') attached.add(args[0]);
  expect(frame()).toBe(3);
  env.wetness = 1;
  frame();
  expect(frame(), 'made again with the weather in them').toBe(3);
  renderer.setQuality({ maxLights: 4 });
  frame();
  expect(frame(), 'and with fewer lamps').toBe(3);
});

/* As its twin on WebGPU: a face made at load, whose own material is first drawn when somebody comes near. */
test('NAMES A MESH THAT WAS THERE ALL ALONG AND WAS MISSING THE FIRST TIME IT WAS DRAWN', () => {
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const driver = { done: false };
  const { canvas } = recordingGl({
    extensions: ['KHR_parallel_shader_compile'],
    compiling: driver,
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ pipelineCompile: 'skip' }));
  const face = renderer.createMesh(GEOMETRY, { label: 'face' });
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const frame = (isNear: boolean): void => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.setMaterial(isNear ? { model: skinModel() } : null);
    renderer.drawMesh(face, mat4.create());
    renderer.endFrame();
  };
  for (let i = 0; i < THERE_FOR_FRAMES; i++) frame(false);
  frame(true);
  frame(true);
  driver.done = true;
  frame(true);
  const words = said.mock.calls
    .map(([first]) => String(first))
    .filter((one) => /not drawn/.test(one));
  said.mockRestore();
  expect(words).toHaveLength(1);
  expect(words[0]).toMatch(/not drawn for 2 frames while.*: face\. prepareMesh/);
});

/**
 * **A draw prepared before its first frame is drawn in it, where draws skip a compile**, as WebGPU's
 * twin asserts: a skin material on a mesh and a hair material on an instanced batch, prepared and
 * `ready()` awaited while the driver finishes, are each drawn in the very first frame; the control,
 * the same draws unprepared, starts their programs there and leaves both out.
 */
test('DRAWS A PREPARED MESH AND BATCH IN THEIR FIRST FRAME WHERE DRAWS SKIP, AND LEAVES THE UNPREPARED OUT', async () => {
  for (const prepared of [false, true]) {
    const driver = { done: false };
    const { gl, canvas, calls } = recordingGl({
      extensions: ['KHR_parallel_shader_compile'],
      compiling: driver,
    });
    const renderer = new Renderer(canvas, resolveRenderQuality({ pipelineCompile: 'skip' }));
    const mesh = new Mesh(gl, GEOMETRY);
    const batch = renderer.createInstanced(mesh, 1);
    const one = createMeshInstances(1);
    one.count = 1;
    one.models.set(mat4.create());
    renderer.uploadInstanced(batch, one);
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    if (prepared) {
      renderer.prepareMesh(mesh, { model: skinModel() });
      renderer.prepareInstanced(batch, { model: hairModel() });
    }
    driver.done = true;
    await renderer.ready();
    calls.length = 0;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.setMaterial({ model: skinModel() });
    renderer.drawMesh(mesh, mat4.create());
    renderer.setMaterial({ model: hairModel() });
    renderer.drawInstanced(batch, one);
    renderer.setMaterial(null);
    const drawn = calls.filter(
      (call) => call.name === 'drawElements' || call.name === 'drawElementsInstanced',
    ).length;
    expect(drawn, prepared ? 'prepared' : 'control').toBe(prepared ? 2 : 0);
  }
});

/** The other backend's test of the same: a new look is swapped in once it is there. */
test('SAYS WHEN WHAT ONE CALL PREPARES IS THERE, whatever else is still compiling', async () => {
  const driver = { done: false };
  const { gl, canvas } = recordingGl({
    extensions: ['KHR_parallel_shader_compile'],
    compiling: driver,
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ pipelineCompile: 'skip' }));
  const mesh = new Mesh(gl, GEOMETRY);
  let isThere = false;
  const skin = renderer.prepareMesh(mesh, { model: skinModel() }).then(() => (isThere = true));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(isThere).toBe(false);
  driver.done = true;
  await skin;
  /* Where nothing is compiled ahead it is there at once. */
  driver.done = false;
  await renderer.prepareMesh(mesh, null);
  await renderer.prepareMesh(mesh, { model: skinModel() });
});

/**
 * **The sun's moving layer is read through the matrix its pass was drawn with**, on the next frame,
 * which is when a switch asked for is compiled in. With the environment's own matrix nothing changes
 * and the layer is read through it; with a tight one of its own, that one and its span.
 */
test('READS THE MOVING LAYER THROUGH THE MATRIX ITS PASS WAS DRAWN WITH, AND ITS SPAN', () => {
  const wide = mat4.create();
  const tight = mat4.create();
  computeLightMatrix([0.4, 0.8, 0.45], 0, 0, 0, 40, 2048, wide);
  computeLightMatrix([0.4, 0.8, 0.45], 0, 0, 0, 3, 2048, tight);
  for (const own of [false, true]) {
    const { canvas, calls } = recordingGl({
      uniforms: ['uMovingLightViewProj', 'uMovingShadowDepthSpan'],
    });
    const renderer = new Renderer(canvas, resolveRenderQuality({}));
    const camera = new Camera();
    const env = createEnvironment();
    env.lightViewProj = wide;
    const frame = (): void => {
      renderer.beginShadowPass(own ? tight : wide, 'dynamic');
      renderer.endShadowPass();
      renderer.beginFrame([0, 0, 0]);
      renderer.bindMeshPass(camera, env);
    };
    frame();
    calls.length = 0;
    frame();
    const last = (name: string, verb: string): unknown[] =>
      calls
        .filter((c) => c.name === verb && (c.args[0] as { name?: string } | null)?.name === name)
        .at(-1)?.args ?? [];
    expect(
      Array.from(last('uMovingLightViewProj', 'uniformMatrix4fv')[2] as Float32Array),
      `${own}`,
    ).toEqual(Array.from(own ? tight : wide));
    expect(last('uMovingShadowDepthSpan', 'uniform1f')[1] as number, `${own}`).toBeCloseTo(
      own ? 18 : 240,
      3,
    );
  }
});

/** As on the other backend: the last pass to fill the layer says whether it stands in the static map's place. */
test('SAYS THAT THE MOVING LAYER HOLDS EVERYTHING NEAR ONLY WHERE A NEAR PASS FILLED IT', () => {
  const matrix = mat4.create();
  computeLightMatrix([0.4, 0.8, 0.45], 0, 0, 0, 9, 2048, matrix, 120);
  const { canvas, calls } = recordingGl({ uniforms: ['uSunLayers'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const bits = (layer: 'dynamic' | 'near'): unknown => {
    expect(renderer.beginShadowPass(matrix, layer)).toBe(true);
    renderer.endShadowPass();
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(new Camera(), createEnvironment());
    return calls
      .filter((c) => (c.args[0] as { name?: string } | null)?.name === 'uSunLayers')
      .at(-1)?.args[1];
  };
  expect([bits('dynamic'), bits('near'), bits('dynamic')]).toEqual([2, 6, 2]);
});

/**
 * **A shadow pass says whether it opened**, so a caller on either backend may skip what it cannot
 * draw, and a device without room for the moving layer's own matrix says so before one is chosen.
 */
/*
 * With screen effects off the canvas is multisampled itself, so four samples asked for are four drawn: a consumer was told
 * at every start that its context gave one, which it did not.
 */
test('SAYS A SCENE HAS FEWER SAMPLES THAN ASKED ONLY WHERE IT HAS, the canvas’s own where there is no scene target', () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const said = (): number =>
    warned.mock.calls.filter((call) => String(call[0]).includes('multisampling was requested'))
      .length;
  const quality = resolveRenderQuality({ screenEffects: false, sceneSamples: 4 });
  new Renderer(recordingGl({ canvasSamples: 4 }).canvas, quality);
  expect(said(), 'a canvas of four').toBe(0);
  new Renderer(recordingGl({ canvasSamples: 1 }).canvas, quality);
  expect(said(), 'a canvas of one').toBe(1);
  vi.restoreAllMocks();
});

/** A part with room for the lit stage and for one vector more: the stage is 65 since its lamps are in a block. */
const NO_ROOM = 66;

test('is made where the near sun is said beforehand, with room for it and without', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const quality = resolveRenderQuality({ movingSun: true, directionalShadows: true });
  expect(new Renderer(recordingGl({}).canvas, quality).movingSunMatrix).toBe(true);
  expect(
    new Renderer(recordingGl({ fragmentUniformVectors: NO_ROOM }).canvas, quality).movingSunMatrix,
  ).toBe(false);
  vi.restoreAllMocks();
});

test('SAYS WHETHER THERE IS A SHADOW PASS TO DRAW INTO, AND WHOSE MATRIX THE MOVING LAYER IS READ BY', () => {
  const asked = (quality: Parameters<typeof resolveRenderQuality>[0]): boolean[] => {
    const { canvas } = recordingGl({});
    const renderer = new Renderer(canvas, resolveRenderQuality(quality));
    return (['static', 'static-peel', 'dynamic'] as const).map((layer) => {
      const open = renderer.beginShadowPass(mat4.create(), layer);
      renderer.endShadowPass();
      return open;
    });
  };
  expect(asked({})).toEqual([true, true, true]);
  expect(asked({ directionalShadowDepthLayers: 1 })).toEqual([true, false, true]);
  expect(asked({ directionalShadows: false })).toEqual([false, false, false]);

  const roomy = recordingGl({});
  expect(new Renderer(roomy.canvas, resolveRenderQuality({})).movingSunMatrix).toBe(true);
  const least = recordingGl({ fragmentUniformVectors: NO_ROOM });
  expect(new Renderer(least.canvas, resolveRenderQuality({})).movingSunMatrix).toBe(false);
});

/*
 * **Every game made of files asks for it**, and a renderer that was asked threw as it was made: whether the matrix fits was
 * worked out before how many lights there is room for. And it takes no light away: where the two do not both fit, the lights
 * stay and the matrix does without, as it does where nobody asked beforehand.
 */
test('A RENDERER ASKED FOR THE MOVING SUN BEFOREHAND IS MADE, with it where it fits and with as many lights either way', () => {
  for (const [vectors, fits] of [
    [1024, true],
    [256, true],
    [NO_ROOM, false],
  ] as const) {
    const made = (movingSun: boolean) =>
      new Renderer(
        recordingGl({ fragmentUniformVectors: vectors }).canvas,
        resolveRenderQuality({ movingSun }),
      );
    const [asked, plain] = [made(true), made(false)];
    expect(asked.movingSunMatrix, `${vectors} vectors`).toBe(fits);
    expect(asked.shadedLights, `${vectors} vectors`).toBe(plain.shadedLights);
  }
});

/**
 * **A material's projection reaches every flat program, and a pass starts without one.** What
 * WebGPU's twin asserts from its blocks, asserted here from the uploads: `uWorldUv` carries the
 * material's kind, repeats a metre and sharpness, and `bindMeshPass` puts zeros back.
 */
test("WRITES A MATERIAL'S PROJECTION FOR ITS DRAWS, AND A PASS FORGETS IT", () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uWorldUv'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  const env = createEnvironment();
  /** The last upload of `uWorldUv`. */
  const lanes = (): number[] => {
    const call = calls
      .filter(
        (c) =>
          c.name === 'uniform4fv' && (c.args[0] as { name?: string } | null)?.name === 'uWorldUv',
      )
      .at(-1);
    return Array.from((call?.args[1] as Float32Array | undefined) ?? []);
  };
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({ projection: { kind: 'planar', scale: 2 } });
  expect(lanes()).toEqual([1, 2, 4, 0]);
  renderer.setMaterial({ projection: { kind: 'triplanar', scale: 0.5, sharpness: 8 } });
  expect(lanes()).toEqual([2, 0.5, 8, 0]);
  renderer.bindMeshPass(camera, env);
  expect(lanes()).toEqual([0, 0, 0, 0]);
});

/**
 * **Occlusion fades past the distance the caller set, over its radius, and none until one is set**,
 * as WebGPU's twin asserts from its uniform block: the estimate is handed the two numbers, held from
 * frame to frame, and a distance that is not a finite number at or above zero hands it "none".
 */
test('HANDS THE OCCLUSION ESTIMATE THE FADE THE CALLER SET, HELD, AND NONE UNTIL ONE IS SET', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uFade'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ ambientOcclusion: 0.85 }));
  const camera = new Camera();
  const env = createEnvironment();
  const frame = (): number[] => {
    const from = calls.length;
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.endFrame();
    const call = calls
      .slice(from)
      .filter((c) => (c.args[0] as { name?: string } | null)?.name === 'uFade')
      .at(-1);
    return call === undefined ? [] : Array.from(call.args[1] as Float32Array);
  };
  expect(frame()).toEqual([-1, 0]);
  renderer.setAmbientOcclusionFade(80, 50);
  expect(frame()).toEqual([80, 50]);
  expect(frame(), 'held until changed').toEqual([80, 50]);
  renderer.setAmbientOcclusionFade(Number.POSITIVE_INFINITY, 50);
  expect(frame(), 'never fading is no fade').toEqual([-1, 0]);
  renderer.setAmbientOcclusionFade(20, -3);
  expect(frame(), 'a radius below zero is a cut at the distance').toEqual([20, 0]);
});

/**
 * **A thin surface's light from behind is its material's, and a pass starts without one**: the
 * glass tint's spare lane, held to 0..1, as WebGPU's twin asserts from its blocks.
 */
test("CARRIES A MATERIAL'S LIGHT FROM BEHIND IN THE GLASS TINT'S SPARE LANE, AND A PASS FORGETS IT", () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uGlassTint'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  const env = createEnvironment();
  const lane = (): number =>
    (calls
      .filter(
        (c) =>
          c.name === 'uniform4f' && (c.args[0] as { name?: string } | null)?.name === 'uGlassTint',
      )
      .at(-1)?.args[4] ?? -1) as number;
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({ diffuseTransmission: 0.6 });
  expect(lane()).toBe(Math.fround(0.6));
  renderer.setMaterial({ diffuseTransmission: 3 });
  expect(lane()).toBe(1);
  renderer.bindMeshPass(camera, env);
  expect(lane()).toBe(0);
});

/**
 * **A thin surface's light through is its own colour where it names one, and a pane does not keep
 * it.** The colour rides the glass tint's colour lanes, which no opaque material reads otherwise,
 * with −1 meaning "the albedo"; a pane drawn between two draws of the material writes its own tint
 * there, and must put the material's back, or the next draw lets light through in the pane's colour.
 */
test("CARRIES A THIN SURFACE'S TRANSMISSION COLOUR IN THE GLASS TINT, AND A PANE PUTS IT BACK", () => {
  const { gl, canvas, calls } = recordingGl({
    uniforms: ['uGlassTint'],
    extensions: ['EXT_color_buffer_float'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: true }));
  const camera = new Camera();
  const env = createEnvironment();
  const mesh = new Mesh(gl, GEOMETRY);
  const tint = (): number[] =>
    (calls
      .filter(
        (c) =>
          c.name === 'uniform4f' && (c.args[0] as { name?: string } | null)?.name === 'uGlassTint',
      )
      .at(-1)
      ?.args.slice(1) ?? []) as number[];
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({ diffuseTransmission: 0.5, transmissionColor: [0.18, 0, 0.003] });
  const named = [0.18, 0, 0.003, 0.5].map(Math.fround);
  expect(tint()).toEqual(named);
  const before = calls.length;
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1, {
    glass: { transmission: 0.9, frost: 0, tint: [1, 0.5, 0.25] },
  });
  const pane = calls
    .slice(before)
    .filter(
      (c) =>
        c.name === 'uniform4f' && (c.args[0] as { name?: string } | null)?.name === 'uGlassTint',
    );
  expect(pane[0]?.args.slice(1, 4), 'the control: the pane wrote its own tint').toEqual([
    1, 0.5, 0.25,
  ]);
  expect(tint(), "and the material's colour is back after it").toEqual(named);
  renderer.setMaterial({ diffuseTransmission: 0.5, transmissionColor: [-2, 0, 0] });
  expect(tint().slice(0, 3), 'a colour below zero is no light, not the albedo').toEqual([0, 0, 0]);
  renderer.setMaterial({ diffuseTransmission: 0.5 });
  expect(tint(), 'none named: the albedo, as before').toEqual([-1, -1, -1, 0.5]);
});

/**
 * **A material's layers are its own, their mask where a model's map goes, and a pass forgets
 * them**, as WebGPU's twin asserts from its blocks: the repeats, count and glow uploaded, the model
 * told it has no map of its own, and zeros at the next pass.
 */
test("WRITES A MATERIAL'S LAYERS, KEEPS THE MODEL OFF ITS MASK, AND A PASS FORGETS THEM", () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uLayers', 'uModelParams', 'uWorldUv'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  const env = createEnvironment();
  const mask = renderer.createSurfaceTexture({ width: 4, height: 4 } as unknown as TexImageSource);
  const last = (name: string): number[] =>
    Array.from(
      (calls
        .filter(
          (c) => c.name === 'uniform4fv' && (c.args[0] as { name?: string } | null)?.name === name,
        )
        .at(-1)?.args[1] as Float32Array | undefined) ?? [],
    );
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({ model: hairModel(), layers: { mask, repeats: [4, 2], emissiveLayer: 1 } });
  expect(last('uLayers')).toEqual([4, 2, 1, 1, 1, 2, 1, 0, 0, 0, -1, 0, 0, -1, 0, 0]);
  expect(last('uModelParams')[7], 'the mask is not the model’s map').toBe(0);
  /* A mask in the ORM array leaves the model's slot to its own map, a lightmap's page among them. */
  const page = renderer.createSurfaceTexture({ width: 4, height: 4 } as unknown as TexImageSource);
  renderer.setMaterial({
    model: hairModel(),
    modelMap: page,
    layers: { mask: 'orm', repeats: [4, 2] },
  });
  expect(last('uLayers').slice(5, 8), 'two layers, the mask in the ORM array').toEqual([2, -1, 1]);
  expect(last('uModelParams')[7], 'and the model has its map').toBe(1);
  /* A layered material asking for three planes is laid on one, and said so. */
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  renderer.setMaterial({
    projection: { kind: 'triplanar', scale: 0.5, sharpness: 8 },
    layers: { mask: 'vertex', repeats: [4, 2] },
  });
  expect(last('uWorldUv').slice(0, 2), 'planar, at its own scale').toEqual([1, 0.5]);
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
  renderer.bindMeshPass(camera, env);
  expect(last('uLayers')).toEqual(new Array(16).fill(0));
});

/**
 * **A layered material's picks and looks reach the lit stage, the identity for one that asks for
 * none, and a pass forgets them**, as WebGPU's twin asserts from its blocks. The identity matters
 * as much as the values: once one material turns `LAYER_LOOKS` on, every layered material is drawn
 * through it, and one that named nothing must read layer `i`, untinted, as it did before.
 */
test("WRITES A LAYERED MATERIAL'S PICKS AND LOOKS, THE IDENTITY WHERE IT NAMES NONE, AND A PASS FORGETS THEM", () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uLayerLooks'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  const env = createEnvironment();
  const last = (): number[] =>
    Array.from(
      (calls
        .filter(
          (c) =>
            c.name === 'uniform4fv' &&
            (c.args[0] as { name?: string } | null)?.name === 'uLayerLooks',
        )
        .at(-1)?.args[1] as Float32Array | undefined) ?? [],
    );
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({
    layers: {
      mask: 'orm',
      repeats: [8, 4],
      arrayLayers: [12, 3],
      extrasAt: 40,
      meshOcclusion: 0.5,
      looks: [null, { tint: [2, 1, 0.5], normalStrength: 3, roughness: [0.25, 0.75] }],
    },
  });
  expect(last().slice(0, 8), 'the picks, the extras and the occlusion').toEqual([
    12, 3, 2, 3, 4, 40, 0.5, 0,
  ]);
  expect(last().slice(16, 24), "the second layer's look").toEqual([2, 1, 0.5, 3, 0.25, 0.75, 0, 1]);
  renderer.setMaterial({ layers: { mask: 'orm', repeats: [8, 4] } });
  expect(last().slice(0, 16), 'a material that names none reads layer i, untinted').toEqual([
    0, 1, 2, 3, 4, 2, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1,
  ]);
  renderer.bindMeshPass(camera, env);
  expect(last()).toEqual(new Array(60).fill(0));
});

/**
 * **A draw may spend its own opacity on the screen door**: the third lane of `uWriteMode`, beside
 * the fade and independent of it, and taken back by `bindMeshPass` as the fade is. What WebGPU's
 * twin asserts from its blocks, asserted here from the uploads.
 */
test('AN OPACITY DITHER IS PER-DRAW STATE BESIDE THE FADE, AND A PASS TAKES IT BACK', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uWriteMode'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  const env = createEnvironment();
  /** The three lanes the last upload of `uWriteMode` carried. */
  const lanes = (): number[] => {
    const call = calls
      .filter(
        (c) =>
          c.name === 'uniform3f' && (c.args[0] as { name?: string } | null)?.name === 'uWriteMode',
      )
      .at(-1);
    return (call?.args.slice(1) ?? []) as number[];
  };

  renderer.bindMeshPass(camera, env);
  renderer.setDitherOpacity(true);
  expect(lanes()).toEqual([0, 0, 1]);
  renderer.setDitherFade(0.5);
  expect(lanes()).toEqual([0, 0.5, 1]);
  renderer.setDitherOpacity(false);
  expect(lanes()).toEqual([0, 0.5, 0]);
  renderer.setDitherOpacity(true);
  renderer.bindMeshPass(camera, env);
  expect(lanes()).toEqual([0, 0, 0]);
});

/**
 * **A program built in the middle of a pass takes the fade and the opacity dither the caller set.**
 * A surface model's program is compiled the first time a draw asks for one, and its pass state
 * used to zero both, in that program and in the renderer, so the draw that asked drew whole and
 * so did every draw after it until the next setter. Read per draw, off the program each draw used.
 */
test('A PROGRAM BUILT MID-PASS DRAWS WITH THE FADE AND THE OPACITY DITHER ALREADY SET', () => {
  const { gl, canvas, calls } = recordingGl({ uniforms: ['uWriteMode'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  renderer.setDitherFade(0.4);
  renderer.setDitherOpacity(true);
  renderer.setMaterial({ model: skinModel() });
  renderer.drawMesh(mesh, mat4.create());
  renderer.setMaterial(null);
  renderer.drawMesh(mesh, mat4.create());
  madeBy(renderer);

  /* Each program's last `uWriteMode`, and what the program current at each draw held. */
  const held = new Map<unknown, number[]>();
  const drawn: number[][] = [];
  let program: unknown = null;
  for (const call of calls) {
    if (call.name === 'useProgram') program = call.args[0];
    if (
      call.name === 'uniform3f' &&
      (call.args[0] as { name?: string } | null)?.name === 'uWriteMode'
    ) {
      held.set(program, call.args.slice(1) as number[]);
    }
    if (call.name === 'drawElements') drawn.push(held.get(program) ?? []);
  }
  expect(drawn).toEqual([
    [0, 0.4, 1],
    [0, 0.4, 1],
  ]);
});

/**
 * **A material may state its own reflectivity and environment gain**, and its draws wear them
 * whatever the setters say; one stating neither wears the setters', as every material did before.
 * What WebGPU's twin asserts from its blocks, asserted here from the uploads.
 */
test("A MATERIAL STATING ITS REFLECTIVITY AND ENVIRONMENT GAIN WEARS THEM, AND ONE STATING NEITHER WEARS THE PASS'S", () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uEnvironmentDials'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  /** The reflectivity and gain the last upload of `uEnvironmentDials` carried. */
  const dials = (): number[] => {
    const call = calls
      .filter(
        (c) =>
          c.name === 'uniform4fv' &&
          (c.args[0] as { name?: string } | null)?.name === 'uEnvironmentDials',
      )
      .at(-1);
    const value = call?.args[1] as Float32Array | undefined;
    return value === undefined ? [] : [value[1] as number, value[2] as number];
  };
  renderer.setSurfaceReflectivity(0.25);
  renderer.setEnvironmentGain(2);
  renderer.setMaterial({ reflectivity: 0.75, environmentGain: 4 });
  expect(dials()).toEqual([0.75, 4]);
  renderer.setMaterial({ roughnessScale: 0.5 });
  expect(dials()).toEqual([0.25, 2]);
  renderer.setMaterial({ reflectivity: 0.5 });
  expect(dials()).toEqual([0.5, 2]);
  renderer.setSurfaceReflectivity(0.125);
  expect(dials(), 'the material keeps its own against a setter after it').toEqual([0.5, 2]);
  renderer.setMaterial(null);
  expect(dials()).toEqual([0.125, 2]);
});

/**
 * **A material with no maps leaves an array bound on every surface unit, not nothing.**
 *
 * Every surface map has been a `sampler2DArray` since texture arrays landed, and a sampler reads the
 * unit's *array* target. The stand-ins stayed 2D: a material with no normal, ORM or emissive map
 * bound an empty 2D texture on a unit the shader reads as an array, and one with no albedo bound
 * nothing at all — so those samplers were incomplete, which is the state `emptyTexture.ts` records
 * page-faulting an RDNA4 card when a driver fetched the descriptor ahead of the branch that skips
 * the read.
 */
test('A MATERIAL WITH NO MAPS LEAVES AN ARRAY STAND-IN ON EVERY SURFACE UNIT', () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  calls.length = 0;
  renderer.setMaterial({ roughnessScale: 0.5 });

  const arrayOn = new Map<number, unknown>();
  let unit = 0;
  for (const call of calls) {
    if (call.name === 'activeTexture') unit = (call.args[0] as number) - gl.TEXTURE0;
    if (call.name === 'bindTexture' && call.args[0] === gl.TEXTURE_2D_ARRAY) {
      arrayOn.set(unit, call.args[1]);
    }
  }
  for (const [name, at] of [
    ['albedo', SURFACE_TEXTURE_UNIT],
    ['normal', NORMAL_TEXTURE_UNIT],
    ['ORM', ORM_TEXTURE_UNIT],
    ['emissive', EMISSIVE_TEXTURE_UNIT],
  ] as const) {
    expect(arrayOn.get(at), `the ${name} unit holds an array`).toBeTruthy();
  }
});

/**
 * **Added light fades in the medium, and this backend says so as the other does.** The shader
 * fades where `uFogEnabled` is 2 (see `drawFog.ts`): a glow mixed toward the medium and then added
 * puts the haze into the frame a second time. Each additive draw, single or instanced, writes 2 and
 * hands the pass's 1 back; an additive draw kept out of the medium writes 0.
 */
test('ADDS LIGHT THAT FADES IN THE MEDIUM, single and instanced, and puts the surface rule back', () => {
  const { gl, canvas, calls } = recordingGl({ uniforms: ['uFogEnabled'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, GEOMETRY);
  const batch = renderer.createInstanced(mesh, 2);
  const placed = createMeshInstances(2);
  placed.count = 1;
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  /* Both programs drawn with once, so that what follows is what the draws themselves write. */
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1);
  renderer.drawTranslucentInstanced(batch, placed, 1);
  const start = calls.length;
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1, { additive: true });
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1, { additive: true, fog: false });
  renderer.drawTranslucentMesh(mesh, mat4.create(), 1);
  renderer.drawTranslucentInstanced(batch, placed, 1, { additive: true });
  const written = calls
    .slice(start)
    .filter(
      (call) =>
        call.name === 'uniform1i' &&
        (call.args[0] as { name?: string } | null)?.name === 'uFogEnabled',
    )
    .map((call) => call.args[1]);
  expect(written, 'faded and back, out and back, nothing, faded and back').toEqual([
    2, 1, 0, 1, 2, 1,
  ]);
});

/**
 * **The occlusion is read where the frame's jitter put it, as on the other backend.** Measured from
 * the jittered depth and applied after the temporal resolve took the jitter out, it moved by the
 * jitter every frame at every crevice. A texel stands at its index plus a half less the jitter, in
 * the drawing buffer the jitter was spread over.
 */
test('READS THE OCCLUSION A JITTER ON under the temporal resolve, and where it is without one', () => {
  const offsetOf = (temporalAa: boolean) => {
    const { gl, canvas, calls } = recordingGl({
      extensions: ['EXT_color_buffer_float'],
      uniforms: ['uAoOffset'],
    });
    const renderer = new Renderer(
      canvas,
      resolveRenderQuality({ screenEffects: true, temporalAa, ambientOcclusion: 0.5 }),
    );
    const mesh = new Mesh(gl, GEOMETRY);
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.drawMesh(mesh, mat4.create());
    const start = calls.length;
    renderer.endFrame();
    const written = calls
      .slice(start)
      .filter(
        (call) =>
          call.name === 'uniform2f' &&
          (call.args[0] as { name?: string } | null)?.name === 'uAoOffset',
      )
      .at(-1);
    const inner = renderer as unknown as { temporalJitterX: number; temporalJitterY: number };
    return {
      offset: [written?.args[1], written?.args[2]],
      jitter: [inner.temporalJitterX, inner.temporalJitterY],
      size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    };
  };
  const taa = offsetOf(true);
  expect(taa.jitter[0], 'a frame with a jitter to take out').not.toBe(0);
  expect(taa.offset[0]).toBeCloseTo((taa.jitter[0] as number) / (taa.size[0] as number), 9);
  expect(taa.offset[1]).toBeCloseTo((taa.jitter[1] as number) / (taa.size[1] as number), 9);
  expect(offsetOf(false).offset).toEqual([0, 0]);
});

/**
 * **An empty mesh draws nothing, here as on WebGPU.** A draw of zero indices is silent on this
 * backend, which is why it went unseen, but it was still a call and still a counted draw, and the
 * other backend now skips the same meshes: the two count the same frame. See `Mesh.indexCount`.
 */
test('AN EMPTY MESH DRAWS NOTHING, as a mesh, a translucent mesh or a batch', () => {
  const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const empty = renderer.createMesh({
    positions: new Float32Array(0),
    normals: new Float32Array(0),
    colors: new Float32Array(0),
    emissive: new Float32Array(0),
    indices: new Uint32Array(0),
  } as never);
  const batch = renderer.createInstanced(empty, 1);
  const one = createMeshInstances(1);
  one.count = 1;
  one.models.set(mat4.create());
  renderer.uploadInstanced(batch, one);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  const before = calls.length;
  renderer.drawMesh(empty, mat4.create());
  renderer.drawTranslucentMesh(empty, mat4.create(), 0.5);
  renderer.drawInstanced(batch, one);
  const drawn = calls
    .slice(before)
    .filter((call) => call.name === 'drawElements' || call.name === 'drawElementsInstanced');
  expect(drawn.length, 'nothing is drawn').toBe(0);
});

/*
 * **A view model is drawn into the nearest sliver of depth, and the range is handed back.** A first
 * person's arms and weapon must not go into the wall they are pushed against, and clearing depth to
 * draw them over it costs every pass that reads depth afterwards. Reported from a game that squeezed
 * the depth itself through a camera of its own, for want of a pass. Here the context has no
 * `EXT_clip_control`, so it draws conventional depth and the near end is 0.
 */
test('a view model squeezes its depth into the near end of the range, and hands it back', () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const ranges = (): unknown[][] =>
    calls.filter((call) => call.name === 'depthRange').map((call) => call.args);

  renderer.beginViewModel();
  expect(ranges().at(-1)).toEqual([0, 0.01]);
  renderer.endViewModel();
  expect(ranges().at(-1)).toEqual([0, 1]);
});

/*
 * **A shadow is drawn in the conventional sense, and what comes after it in the frame's own.** The frame's was handed back
 * as the one the engine wants rather than the one this context got, so where `EXT_clip_control` is missing the first sun
 * shadow of a frame turned the compare round and nothing of the world was drawn after it: a sky, and no world under it.
 */
test.each([
  ['conventional', [], 0x0203],
  ['reversed', ['EXT_clip_control'], 0x0206],
])('A SHADOW PASS HANDS THE FRAME ITS OWN DEPTH COMPARE BACK, %s', (_, extensions, frame) => {
  const { canvas, calls } = recordingGl({ extensions });
  const renderer = new Renderer(canvas, resolveRenderQuality({ directionalShadows: true }));
  const compare = (): unknown =>
    calls.filter((call) => call.name === 'depthFunc').at(-1)?.args[0] ?? null;
  expect(compare(), 'as the frame starts').toBe(frame);
  renderer.beginShadowPass(new Float32Array(16));
  expect(compare(), 'while a shadow is drawn').toBe(0x0203);
  renderer.endShadowPass();
  expect(compare(), 'after it').toBe(frame);
});

test('reversed depth puts the view model at the top of the range', () => {
  const { canvas, calls } = recordingGl({ extensions: ['EXT_clip_control'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  expect(renderer.reversedDepth, 'this context must really be reversed').toBe(true);

  renderer.beginViewModel(0.05);
  const last = calls.filter((call) => call.name === 'depthRange').at(-1)?.args ?? [];
  expect(last[0]).toBeCloseTo(0.95, 6);
  expect(last[1]).toBe(1);
});

/*
 * **A blended mesh is posed as an opaque one is.** `drawTranslucentMesh` took the plain program
 * whatever the mesh was, so a coat of glass on a walking figure hung in its bind pose on this backend
 * and followed the body on the other. And with order-independent transparency a draw is replayed at the
 * frame's end, after the palette it was drawn under has been replaced by the next figure's, so the
 * queue has to bring it: two figures, two palettes, and each replayed under its own.
 */
test.each([
  ['sorted', false],
  ['order-independent', true],
])('A BLENDED RIG IS DRAWN UNDER THE POSE IT WAS GIVEN, %s', (_, orderIndependent) => {
  const { canvas, calls } = recordingGl({
    extensions: ['EXT_color_buffer_float'],
    uniforms: ['uMorphActive'],
  });
  /* What each call was handed as it was handed it: the arrays are scratch, rewritten by the next. */
  const keep = calls.push.bind(calls);
  calls.push = (...made) =>
    keep(
      ...made.map(({ name, args }) => ({
        name,
        args: args.map((arg) => (arg instanceof Float32Array ? arg.slice() : arg)),
      })),
    );
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, orderIndependent }),
  );
  const rigged = renderer.createMesh({
    ...GEOMETRY,
    joints: new Float32Array(12),
    weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    morphTargetCount: 2,
    morphTargets: new Float32Array(18),
  });
  const rigid = renderer.createMesh(GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  /* One array a figure poses every palette in, as a game does. */
  const palette = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const weights = new Float32Array(2);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  const start = calls.length;
  for (const x of [3, 7]) {
    palette[12] = x;
    weights[1] = x / 10;
    renderer.setSkinPalette(palette);
    renderer.setMorphWeights(weights);
    renderer.drawTranslucentMesh(rigged, mat4.create(), 0.5);
  }
  renderer.drawTranslucentMesh(rigid, mat4.create(), 0.5);
  renderer.setSkinPalette(null);
  renderer.setMorphWeights(null);
  renderer.endFrame();

  const sourceOf = new Map<unknown, string>();
  const vertexOf = new Map<unknown, string>();
  for (const call of calls) {
    if (call.name === 'shaderSource') sourceOf.set(call.args[0], String(call.args[1]));
    const source = call.name === 'attachShader' ? (sourceOf.get(call.args[1]) ?? '') : '';
    if (source.includes('gl_Position')) vertexOf.set(call.args[0], source);
  }
  const draws: string[] = [];
  let program: unknown = null;
  let posed = 0;
  let leaning: number[] = [];
  for (const { name, args } of calls.slice(start)) {
    if (name === 'useProgram') program = args[0];
    /* A palette is one joint here, and nothing else this frame uploads is four texels by one. */
    if (name === 'texSubImage2D' && args[4] === 4 && args[5] === 1)
      posed = (args[8] as Float32Array)[12] ?? 0;
    if (name === 'uniform4fv' && (args[0] as { name?: string } | null)?.name === 'uMorphActive')
      leaning = Array.from((args[1] as Float32Array).slice(0, 2));
    if (name !== 'drawElements') continue;
    const vertex = vertexOf.get(program) ?? '';
    if (!vertex.includes('uJointPalette')) draws.push('rigid');
    else draws.push(`at ${posed}, target ${leaning[1]} at ${leaning[0]?.toFixed(1)}`);
  }
  const set = ['at 3, target 1 at 0.3', 'at 7, target 1 at 0.7', 'rigid'];
  expect(draws).toEqual(orderIndependent ? [...set, ...set] : set);
});

/**
 * **A garment's draw is placed by its cloth and reads this frame's particles; the draw after it is
 * skinned alone.** The twin of the WebGPU test of the same name. Two frames, so the swap is watched:
 * the particle unit holds the texture the update just wrote, a different one each frame.
 */
test("A GARMENT DRAW READS THIS FRAME'S PARTICLES, AND THE DRAW AFTER IT NONE", () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, {
    ...GEOMETRY,
    joints: new Float32Array(12),
    weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
  });
  const binding = renderer.createClothBinding(mesh, {
    triangles: new Uint32Array([0, 0, 0, 1, 1, 1, 2, 2, 2]),
    coordinates: new Float32Array(6),
    offsets: new Float32Array(3),
    weights: new Float32Array([1, 1, 1]),
    rest: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  });
  const particles = renderer.createClothParticles(3);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const written: unknown[] = [];

  for (let frame = 0; frame < 2; frame++) {
    renderer.updateClothParticles(particles, new Float32Array(9).fill(frame));
    written.push(calls.filter((call) => call.name === 'bindTexture').at(-2)?.args[1]);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.setSkinPalette(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    const start = calls.length;
    renderer.setCloth(binding, particles);
    renderer.drawMesh(mesh, mat4.create());
    renderer.setCloth(null);
    renderer.drawMesh(mesh, mat4.create());

    /* Each draw's program, by the vertex source attached to it, and the particle unit's texture. */
    const vertexOf = new Map<unknown, string>();
    const sourceOf = new Map<unknown, string>();
    let program: unknown = null;
    let unit = 0;
    let particleUnit: unknown = null;
    const draws: { cloth: boolean; particles: unknown }[] = [];
    for (const [k, call] of calls.entries()) {
      if (call.name === 'shaderSource') sourceOf.set(call.args[0], String(call.args[1]));
      if (call.name === 'attachShader') {
        const source = sourceOf.get(call.args[1]) ?? '';
        if (!source.includes('gl_FragColor') && source.includes('gl_Position')) {
          vertexOf.set(call.args[0], source);
        }
      }
      if (k < start) continue;
      if (call.name === 'useProgram') program = call.args[0];
      if (call.name === 'activeTexture') unit = (call.args[0] as number) - gl.TEXTURE0;
      if (call.name === 'bindTexture' && unit === CLOTH_PARTICLES_TEXTURE_UNIT) {
        particleUnit = call.args[1];
      }
      if (call.name === 'drawElements') {
        const vertex = vertexOf.get(program) ?? '';
        draws.push({
          cloth: vertex.includes('const bool CLOTH_BOUND = true;'),
          particles: particleUnit,
        });
      }
    }
    expect(
      draws.map((draw) => draw.cloth),
      `frame ${frame}`,
    ).toEqual([true, false]);
    expect(draws[0]?.particles, `frame ${frame}: the particles just written`).toBe(written[frame]);
    renderer.endFrame();
  }
  expect(written[0], 'the second update writes the other texture').not.toBe(written[1]);
});

/**
 * **A material's model draws through that model's program, and the next material back through the
 * standard one** — the twin of the WebGPU test of the same name. Read off the draw calls in order:
 * each draw's program, by the fragment source attached to it, and the `uModelParams` it was handed.
 */
test("A MATERIAL'S MODEL CHOOSES THE PROGRAM, AND AN EYE'S AXIS IS EACH DRAW'S", () => {
  const { gl, canvas, calls } = recordingGl({ uniforms: ['uModelParams'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());

  const fragmentOf = new Map<unknown, string>();
  const sourceOf = new Map<unknown, string>();
  let program: unknown = null;
  let read = 0;
  /*
   * The draw's program and the numbers it was last handed, read **straight after the draw**: the
   * renderer uploads from one scratch array, which the recording keeps by reference, so the next
   * material's numbers would overwrite these if they were read at the end.
   */
  const lastDraw = (): { model: string; params: number[] } => {
    let params: number[] = [];
    let drawn = { model: 'none', params };
    for (; read < calls.length; read++) {
      const call = calls[read] as (typeof calls)[number];
      if (call.name === 'shaderSource') sourceOf.set(call.args[0], String(call.args[1]));
      if (call.name === 'attachShader') {
        const source = sourceOf.get(call.args[1]) ?? '';
        if (source.includes('outColor')) fragmentOf.set(call.args[0], source);
      }
      if (call.name === 'useProgram') program = call.args[0];
      if (
        call.name === 'uniform4fv' &&
        (call.args[0] as { name?: string } | null)?.name === 'uModelParams'
      ) {
        params = Array.from(call.args[1] as Float32Array, (v) => Math.round(v * 1e6) / 1e6);
      }
      if (call.name === 'drawElements') {
        const fragment = fragmentOf.get(program) ?? '';
        const on = ['SKIN', 'EYE', 'HAIR', 'ANISOTROPIC'].find((m) =>
          fragment.includes(`const bool MODEL_${m} = true;`),
        );
        drawn = { model: on ?? 'standard', params };
      }
    }
    return drawn;
  };
  lastDraw();
  renderer.setMaterial({ model: skinModel({ radius: 0.02 }) });
  renderer.drawMesh(mesh, mat4.create());
  const skin = lastDraw();
  renderer.setMaterial({ model: eyeModel() });
  renderer.drawMesh(mesh, mat4.fromYRotation(mat4.create(), Math.PI / 2));
  const eye = lastDraw();
  renderer.setMaterial(null);
  renderer.drawMesh(mesh, mat4.create());
  madeBy(renderer);
  const plain = lastDraw();

  expect([skin.model, eye.model, plain.model]).toEqual(['SKIN', 'EYE', 'standard']);
  /* The radius as Burley's distance, two fifths of it: 0.02 / 2.5. See `SKIN_MEAN_EXIT`. */
  expect(skin.params.slice(0, 4)).toEqual([0.85, 0.35, 0.22, 0.008]);
  /* A quarter turn about Y takes the eye's +Z to +X, written for that draw. */
  expect(eye.params.slice(4, 7)).toEqual([1, 0, 0]);
});

/*
 * **Screen-space skin draws in three halves, the second and third each into a target of its own,
 * and is spread once** — the twin of the WebGPU test. Under `skinScattering: 'screen-space'` a skin
 * draw is the frame's half and then at once its diffuse's light and its colour, with other
 * framebuffers bound and the depth compared for equality; the frame's end runs the blur's two axes
 * and adds through the scene's kept share. Where the driver will not render to half floats, or the
 * profile did not ask, skin is one draw, whole.
 */
test('SCREEN-SPACE SKIN DRAWS THREE HALVES INTO THREE TARGETS AND IS SPREAD ONCE, AND ONLY WHERE IT CAN BE', () => {
  const cases = [
    ['screen-space', ['EXT_color_buffer_float'], true],
    ['screen-space', [], false],
    ['pre-integrated', ['EXT_color_buffer_float'], false],
  ] as const;
  for (const [skinScattering, extensions, splits] of cases) {
    const { gl, canvas, calls } = recordingGl({ extensions });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const renderer = new Renderer(canvas, resolveRenderQuality({ skinScattering }));
    const mesh = new Mesh(gl, GEOMETRY);
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    const start = calls.length;
    renderer.setMaterial({ model: skinModel() });
    renderer.drawMesh(mesh, mat4.create());
    renderer.setMaterial(null);
    renderer.drawMesh(mesh, mat4.create());
    renderer.endFrame();
    warn.mockRestore();

    const sourceOf = new Map<unknown, string>();
    const fragmentOf = new Map<unknown, string>();
    let program: unknown = null;
    let framebuffer: unknown = null;
    let depthFunc: unknown = null;
    const draws: string[] = [];
    const targets: unknown[] = [];
    let blurs = 0;
    for (const call of calls.slice(0)) {
      if (call.name === 'shaderSource') sourceOf.set(call.args[0], String(call.args[1]));
      if (call.name === 'attachShader') {
        const source = sourceOf.get(call.args[1]) ?? '';
        if (source.includes('out ') && !source.includes('gl_Position')) {
          fragmentOf.set(call.args[0], source);
        }
      }
    }
    for (const call of calls.slice(start)) {
      if (call.name === 'useProgram') program = call.args[0];
      if (call.name === 'bindFramebuffer') framebuffer = call.args[1];
      if (call.name === 'depthFunc') depthFunc = call.args[0];
      const fragment = fragmentOf.get(program) ?? '';
      if (call.name === 'drawElements') {
        const half = fragment.includes('const bool SKIN_DIFFUSE = true;')
          ? 'diffuse'
          : fragment.includes('const bool SKIN_ALBEDO = true;')
            ? 'albedo'
            : fragment.includes('const bool SKIN_SCREEN = true;')
              ? 'scene'
              : fragment.includes('const bool MODEL_SKIN = true;')
                ? 'whole'
                : 'standard';
        draws.push(
          `${half}${half === 'diffuse' || half === 'albedo' ? `:${String(depthFunc)}` : ''}`,
        );
        targets.push(framebuffer);
      }
      if (call.name === 'drawArrays' && fragment.includes('uProfiles')) blurs += 1;
    }
    const halves = draws.map((d) => d.split(':')[0]);
    if (splits) {
      expect(halves, `${skinScattering} ${extensions.join()}`).toEqual([
        'scene',
        'diffuse',
        'albedo',
        'standard',
      ]);
      expect(draws[1]?.split(':')[1], 'the diffuse half finds its depth by equality').toBe(
        String(gl.EQUAL),
      );
      expect(draws[2]?.split(':')[1], 'and so does the colour half').toBe(String(gl.EQUAL));
      expect(targets[1], 'into a target of its own').not.toBe(targets[0]);
      expect(targets[2], 'the colour into another').not.toBe(targets[1]);
      expect(targets[2], 'which is not the frame').not.toBe(targets[0]);
      expect(targets[3], 'and the frame is the frame again after it').toBe(targets[0]);
      expect(blurs, 'across and down, once').toBe(2);
    } else {
      expect(halves, `${skinScattering} ${extensions.join()}`).toEqual(['whole', 'standard']);
      expect(blurs).toBe(0);
    }
  }
  /* A skin drawn after the frame's first blended draw is the whole surface, as on WebGPU. */
  {
    const { gl, canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
    const renderer = new Renderer(canvas, resolveRenderQuality({ skinScattering: 'screen-space' }));
    const mesh = new Mesh(gl, GEOMETRY);
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.drawTranslucentMesh(mesh, mat4.create(), 0.5);
    const start = calls.length;
    renderer.setMaterial({ model: skinModel() });
    renderer.drawMesh(mesh, mat4.create());
    renderer.endFrame();
    const draws = calls.slice(start).filter((call) => call.name === 'drawElements');
    expect(draws, 'one draw, whole').toHaveLength(1);
  }
});

/*
 * **A surface drawn over skin takes the skin's light away where it covers it.** This backend draws a
 * skin's light in place, against the depth there is then, so a shirt drawn after the chest it covers
 * left the chest's light to be added back over the shirt. Each draw says what its samples are in the
 * stencil, and what covered skin left is dropped before the blur reads it.
 *
 * Held by following one sample through the calls rather than by naming them: a sample drawn by the
 * draws in `won` ends at some stencil value, and the drop's own test either takes it or does not.
 */
test('SKIN SOMETHING WAS DRAWN OVER GIVES NO LIGHT, AND SKIN DRAWN OVER SOMETHING DOES', () => {
  const { gl, canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ skinScattering: 'screen-space' }));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  /* The frame's draws are, in order: a wall, a skin of three halves, a shirt, the skin's hand. */
  const frame = (): void => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, createEnvironment());
    renderer.drawMesh(mesh, mat4.create());
    renderer.setMaterial({ model: skinModel() });
    renderer.drawMesh(mesh, mat4.create());
    renderer.setMaterial(null);
    renderer.drawMesh(mesh, mat4.create());
    renderer.setMaterial({ model: skinModel() });
    renderer.drawMesh(mesh, mat4.create());
    renderer.setMaterial(null);
    renderer.endFrame();
  };
  frame();
  const start = calls.length;
  frame();

  const sources = new Map<unknown, string>();
  const blurs = new Set<unknown>();
  for (const call of calls) {
    if (call.name === 'shaderSource') sources.set(call.args[0], String(call.args[1]));
    if (call.name === 'attachShader' && sources.get(call.args[1])?.includes('uProfiles'))
      blurs.add(call.args[0]);
  }
  type Stencil = { on: boolean; func: unknown; ref: number; of: number; mask: number; op: unknown };
  const state: Stencil = { on: false, func: gl.ALWAYS, ref: 0, of: 0xff, mask: 0xff, op: gl.KEEP };
  const draws: Stencil[] = [];
  const drops: (Stencil & { framebuffer: unknown })[] = [];
  let program: unknown = null;
  let framebuffer: unknown = null;
  let cleared = 0;
  let blurred = false;
  for (const [at, { name, args }] of calls.entries()) {
    if (name === 'enable' && args[0] === gl.STENCIL_TEST) state.on = true;
    if (name === 'disable' && args[0] === gl.STENCIL_TEST) state.on = false;
    if (name === 'stencilMask') state.mask = args[0] as number;
    if (name === 'stencilOp') state.op = args[2];
    if (name === 'stencilFunc')
      [state.func, state.ref, state.of] = args as [unknown, number, number];
    if (name === 'useProgram') program = args[0];
    if (name === 'bindFramebuffer') framebuffer = args[1];
    /* The frame before it is followed too, for the state it leaves, and only the second is judged. */
    if (at < start) continue;
    if (name === 'clear' && draws.length === 0) {
      cleared |= args[0] as number;
      expect(state.mask, 'a clear is held by the mask').toBe(0xff);
    }
    if (name === 'drawElements') draws.push({ ...state });
    if (name !== 'drawArrays') continue;
    if (blurs.has(program)) blurred = true;
    else if (state.on && state.func === gl.EQUAL) {
      expect(blurred, 'dropped before the blur has read it').toBe(false);
      drops.push({ ...state, framebuffer });
    }
  }
  expect(cleared & gl.STENCIL_BUFFER_BIT, 'a frame starts with no skin marked').not.toBe(0);
  expect(draws, 'the wall, the skin, the shirt, the hand').toHaveLength(8);
  expect(drops, 'the light and the colour, each in its own target').toHaveLength(2);
  expect(drops[0]?.framebuffer).not.toBe(drops[1]?.framebuffer);

  const WALL = [0];
  const CHEST = [1, 2, 3];
  const SHIRT = [4];
  const HAND = [5, 6, 7];
  const dropped = (...won: number[][]): boolean => {
    let value = 0;
    for (const at of won.flat()) {
      const draw = draws[at] as Stencil;
      if (draw.on && draw.op === gl.REPLACE) value = (value & ~draw.mask) | (draw.ref & draw.mask);
    }
    return drops.every((drop) => (value & drop.of) === (drop.ref & drop.of));
  };
  expect(dropped(CHEST, SHIRT), 'a shirt over a chest').toBe(true);
  expect(dropped(WALL, CHEST), 'a chest in front of a wall').toBe(false);
  expect(dropped(CHEST, SHIRT, HAND), 'a hand in front of both').toBe(false);
  expect(dropped(WALL, SHIRT), 'no skin there at all, so nothing to write').toBe(false);
  expect(state.on, 'and the frame after it starts with the test off').toBe(false);
});

/*
 * **A scene capture draws its callback into the capture, flipped and ungraded, and hands the frame
 * back.** Rows flipped as a probe face's are, since a GL framebuffer's first row is its bottom and
 * an image's its top — so the winding is clockwise for the pass and counter-clockwise after it. The
 * output transform held at none for the pass, as a probe's radiance is, and the frame's put back.
 * A texture that is not a capture is refused, and a side that is not a whole number of pixels is
 * refused by name.
 */
test('A SCENE CAPTURE DRAWS ITS CALLBACK FLIPPED AND UNGRADED, AND HANDS THE FRAME BACK', () => {
  const { canvas, calls, gl } = recordingGl({ uniforms: ['uOutputTransform'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const capture = renderer.createSceneCapture(64, 32);
  const camera = new Camera();
  const graded = (): unknown =>
    calls
      .filter(
        (call) =>
          call.name === 'uniform1i' &&
          (call.args[0] as { name?: string } | null)?.name === 'uOutputTransform',
      )
      .at(-1)?.args[1];
  const winding = (): unknown => calls.filter((call) => call.name === 'frontFace').at(-1)?.args[0];
  let inside: unknown[] = [];
  const drew = renderer.captureScene(capture, camera, [0, 0, 0], (seen) => {
    inside = [winding(), graded(), seen === camera];
  });
  expect(drew).toBe(true);
  expect(inside).toEqual([gl.CW, 0, true]);
  expect(winding(), 'the winding is the frame’s again').toBe(gl.CCW);
  /* And all of it is there to whatever shows it: its alpha was what the frame's occlusion may darken, which is none of hair. */
  const masks = calls
    .map((call, at) => ({ call, at }))
    .filter(({ call }) => call.name === 'colorMask');
  const alone = masks.findIndex(({ call }) => call.args.join() === 'false,false,false,true');
  expect(alone).toBeGreaterThanOrEqual(0);
  const until = masks[alone + 1]?.at ?? 0;
  const between = calls.slice(masks[alone]?.at, until).map(({ name, args }) => `${name} ${args}`);
  expect(between).toContain('clearColor 0,0,0,1');
  expect(between).toContain(`clear ${gl.COLOR_BUFFER_BIT}`);
  const shape = (camera.projection[5] ?? 0) / (camera.projection[0] ?? 1);
  expect(shape, 'the camera is shaped to the capture, 64 by 32').toBeCloseTo(2, 6);
  const image = renderer.createSurfaceTexture(canvas);
  expect(renderer.captureScene(image, camera, [0, 0, 0], () => {})).toBe(false);
  expect(() => renderer.createSceneCapture(0, 32)).toThrow(/createSceneCapture: width/);
  expect(() => renderer.createSceneCapture(64, 1.5)).toThrow(/createSceneCapture: height/);
});

/*
 * **A capture inside a frame leaves the frame alone**: a blended draw inside it does not end the
 * frame's skin spread, and the frame binding its camera again afterwards is one temporal frame.
 * The WebGPU file holds the third half, the pass a mid-frame capture gives back.
 */
test('A BLENDED DRAW INSIDE A CAPTURE DOES NOT END THE FRAME’S SKIN SPREAD ON WEBGL2', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, skinScattering: 'screen-space' }),
  );
  const capture = renderer.createSceneCapture(64, 32);
  const mesh = renderer.createMesh(
    new MeshBuilder().addBox([0, 0, 0], [1, 1, 1], [1, 1, 1]).build(),
  );
  const env = createEnvironment();
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const r = renderer as unknown as { skinScattered: boolean };
  renderer.beginFrame([0, 0, 0]);
  renderer.captureScene(capture, new Camera(), [0, 0, 0], (seen) => {
    renderer.bindMeshPass(seen, env);
    renderer.drawTranslucentMesh(mesh, identity, 1, { additive: true });
  });
  expect(r.skinScattered, 'the frame’s skin is still to be spread').toBe(false);
  renderer.bindMeshPass(new Camera(), env);
  renderer.drawTranslucentMesh(mesh, identity, 1, { additive: true });
  expect(r.skinScattered, 'and the frame’s own blended draw is what spreads it').toBe(true);
  renderer.endFrame();
});

test('A FRAME THAT BINDS ITS CAMERA TWICE IS ONE TEMPORAL FRAME ON WEBGL2', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(
    canvas,
    resolveRenderQuality({ screenEffects: true, temporalAa: true }),
  );
  const camera = new Camera();
  const env = createEnvironment();
  const r = renderer as unknown as { temporalHistory: { frameIndex: number } };
  for (let frame = 0; frame < 3; frame++) {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.bindMeshPass(camera, env);
    renderer.endFrame();
  }
  expect(r.temporalHistory.frameIndex, 'three frames, three steps of the sequence').toBe(3);
});

/*
 * **A registered pass that reads the frame's colour or depth is handed a copy of each**, blitted at
 * its draw with everything drawn before it, as WebGPU hands the colour over in `PrepareContext`. A
 * pass that declares neither is handed neither and costs no blit.
 */
test('A REGISTERED PASS READS THE FRAME’S COLOUR AND DEPTH ON WEBGL2, AND ONLY IF IT ASKS', () => {
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: true }));
  const handed: { color: unknown; depth: unknown }[] = [];
  const keep = (ctx: PassContext): void => {
    if (ctx.backend === 'webgl2') handed.push({ color: ctx.sceneColor, depth: ctx.sceneDepth });
  };
  const plain = renderer.registerPass({ label: 'plain', draw: keep });
  const reader = renderer.registerPass({
    label: 'reader',
    reads: ['colorSnapshot', 'depthSnapshot'],
    draw: keep,
  });
  renderer.beginFrame([0, 0, 0]);
  const blits = (): number => calls.filter((call) => call.name === 'blitFramebuffer').length;
  const before = blits();
  renderer.drawPass(plain);
  expect(blits(), 'a pass that reads nothing takes no copy').toBe(before);
  renderer.drawPass(reader);
  expect(blits(), 'one copy of the colour and one of the depth').toBe(before + 2);
  renderer.endFrame();
  expect(handed[0]).toEqual({ color: null, depth: null });
  expect(handed[1]?.color, 'the reader is handed the colour').not.toBeNull();
  expect(handed[1]?.depth, 'and the depth').not.toBeNull();
});

/*
 * **Particles a compute shader wrote are WebGPU's alone**, since this backend has no compute stage
 * to have written them: asked twice, it says so once and issues no draw either time.
 */
test('PUFFS OF SMOKE SHARE ONE COPY OF THE DEPTH A FRAME, and one that asks for no soft edge takes none', () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: true }));
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const one = new ParticlePool({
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
  one.emit(0, 0, 0, 0, 0, 0, 1, 1);
  one.update(0);
  const copies = (softDepth: number): number => {
    const puffs = [0, 1, 2].map(() =>
      renderer.createParticles(1, { material: 'smoke', blend: 'alpha', softDepth }),
    );
    renderer.beginFrame([0, 0, 0]);
    const before = calls.length;
    for (const puff of puffs) renderer.drawParticles(puff, one.particles, camera, env, 0);
    const drawn = calls.slice(before);
    renderer.endFrame();
    expect(drawn.filter((call) => call.name.startsWith('draw'))).toHaveLength(3);
    return drawn.filter(
      (call) => call.name === 'blitFramebuffer' && call.args[8] === gl.DEPTH_BUFFER_BIT,
    ).length;
  };
  expect(one.particles.count).toBe(1);
  expect(copies(0.5)).toBe(1);
  /* And again in the next, since what stands in front of it has moved. */
  expect(copies(0.5)).toBe(1);
  expect(copies(0)).toBe(0);
});

test('DEVICE PARTICLES ARE REFUSED ONCE IN WORDS ON WEBGL2, AND NOTHING IS DRAWN', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const batch = renderer.createParticles(4, { material: 'spark', blend: 'additive' });
  const before = calls.length;
  const env = createEnvironment();
  const particles = { buffer: {} as GPUBuffer, count: 4 };
  renderer.drawDeviceParticles(batch, particles, new Camera(), env, 0);
  renderer.drawDeviceParticles(batch, particles, new Camera(), env, 0);
  const said = warn.mock.calls.filter((call) => String(call[0]).includes('drawDeviceParticles'));
  expect(said).toHaveLength(1);
  expect(calls.slice(before).filter((call) => call.name.startsWith('draw'))).toHaveLength(0);
  warn.mockRestore();
});

/*
 * **A surface overlay asks the lit stage for fifteen vectors, and a part without them says so**, once
 * and in words, and the next frame builds no overlay in: a program the part refuses to link would throw
 * at a `beginFrame` that must not. Where there is room the next frame's lit programs carry it, which
 * since 4.30.0 is every part there is: a phone's 256 were full of lamps.
 */
test('REFUSES A SURFACE OVERLAY WHERE ITS VECTORS DO NOT FIT, IN WORDS, AND BUILDS IT IN WHERE THEY DO', () => {
  for (const vectors of [NO_ROOM, 256]) {
    const { canvas, calls } = recordingGl({
      fragmentUniformVectors: vectors,
      refuseLinkAbove: vectors,
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const renderer = new Renderer(canvas, resolveRenderQuality({}));
    const camera = new Camera();
    camera.updateMatrices(16 / 9);
    const environment = createEnvironment({});
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, environment);
    const overlay = { rim: { colour: [1, 0, 0] as [number, number, number], intensity: 2 } };
    renderer.setSurfaceOverlay(overlay);
    renderer.setSurfaceOverlay(overlay);
    renderer.endFrame();
    calls.length = 0;
    renderer.beginFrame([0, 0, 0]);
    const built = calls.some(
      (call) =>
        call.name === 'shaderSource' &&
        String(call.args[1]).includes('const bool SURFACE_OVERLAY = true;'),
    );
    const refusals = warn.mock.calls.filter(([message]) =>
      /setSurfaceOverlay is refused/.test(String(message)),
    );
    if (vectors === NO_ROOM) {
      expect(refusals, 'said once, however many draws ask').toHaveLength(1);
      expect(built, 'and no lit program is built with it').toBe(false);
    } else {
      expect(refusals).toHaveLength(0);
      expect(built, 'the next frame builds the overlay in').toBe(true);
    }
    vi.restoreAllMocks();
  }
});

/**
 * **A crowd plays its clip through the animated variant**, its three textures on their own units,
 * the clip's numbers and the clock beside them — and casts through the animated depth variant with
 * the same, so its shadow moves as it does. The twin of the WebGPU suite's `bone animation`.
 */
test('AN ANIMATED BATCH BINDS ITS CLIP, CLOCKS AND CLOCK, IN ITS DRAW AND ITS SHADOW', () => {
  const { canvas, calls } = recordingGl({
    uniforms: ['uBonePlaces', 'uBoneTurns', 'uInstanceClocks', 'uBoneClip', 'uSceneTime'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const env = createEnvironment();
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const mesh = renderer.createMesh({
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
    colors: new Float32Array(9).fill(1),
    emissive: new Float32Array(3),
    indices: new Uint32Array([0, 1, 2]),
    lightmapUvs: new Float32Array([0, 0, 1 / 64, 0, 2 / 64, 0]),
  } as never);
  const clip = renderer.createBoneAnimation({
    bones: 3,
    frames: 2,
    framesPerSecond: 30,
    places: new Float32Array(18),
    turns: new Float32Array(24),
    boneScale: 64,
  });
  const batch = renderer.createInstanced(mesh, 4, { animation: clip });
  const data = createMeshInstances(4);
  data.count = 4;
  renderer.uploadInstanced(batch, data);
  renderer.setAnimationTime(1.5);

  const named = (from: number, uniform: string) =>
    calls
      .slice(from)
      .filter((call) => (call.args[0] as { name?: string } | null)?.name === uniform)
      .map((call) => call.args.slice(1));

  let start = calls.length;
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  renderer.drawInstanced(batch, data);
  expect(named(start, 'uBonePlaces')).toEqual([[BONE_PLACES_TEXTURE_UNIT]]);
  expect(named(start, 'uBoneTurns')).toEqual([[BONE_TURNS_TEXTURE_UNIT]]);
  expect(named(start, 'uInstanceClocks')).toEqual([[INSTANCE_CLOCKS_TEXTURE_UNIT]]);
  expect(named(start, 'uBoneClip')).toEqual([[30, 64]]);
  expect(named(start, 'uSceneTime')).toEqual([[1.5]]);

  start = calls.length;
  renderer.beginShadowPass(mat4.create(), 'static');
  renderer.drawShadowCasters((sink) => sink.instanced?.(batch, data));
  renderer.endShadowPass();
  expect(named(start, 'uSceneTime'), 'the shadow by the same clock').toEqual([[1.5]]);
  expect(named(start, 'uBonePlaces')).toEqual([[BONE_PLACES_TEXTURE_UNIT]]);
});

/*
 * **THE CLEAR IS GRADED AS A PASS GRADES A COLOUR**, the WebGL2 half of the WebGPU test of that
 * name: 0.5 clears to 0.735357 under the default sRGB encode with no composite grading after the
 * frame, and to 0.5 as given under `hdrScene`, whose resolve grades the whole frame.
 */
test('CLEARS TO THE COLOUR GRADED, AND TO THE COLOUR ITSELF WHERE THE RESOLVE GRADES', () => {
  const cleared = (hdrScene: boolean): number => {
    const { canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
    const renderer = new Renderer(canvas, resolveRenderQuality({ hdrScene }));
    renderer.beginFrame([0.5, 0.5, 0.5]);
    return calls.filter((call) => call.name === 'clearColor').at(-1)?.args[0] as number;
  };
  expect(cleared(false)).toBeCloseTo(0.735357, 5);
  expect(cleared(true)).toBe(0.5);
});

/*
 * **PAST THE PRESENT, A PASS GRADES ITSELF EVEN WHERE A COMPOSITE GRADES THE FRAME.** Under
 * `hdrScene` the resolve applies the transform and every pass before it writes linear light. A pass
 * drawn after `endFrame` lands on the canvas the resolve has already written, so nothing grades it
 * after, and it used to write its colour ungraded there: the one surface on screen reading a colour
 * as a display value. Pinned through the mesh pass and a panel, the interface's two usual verbs.
 */
test('PAST THE PRESENT, A PASS GRADES ITSELF UNDER A COMPOSITE THAT GRADES THE FRAME', () => {
  const { canvas, calls } = recordingGl({
    extensions: ['EXT_color_buffer_float'],
    uniforms: ['uOutputTransform'],
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({ hdrScene: true }));
  const env = createEnvironment();
  const camera = new Camera();
  camera.updateMatrices(1);
  const grades = (from: number): unknown[] =>
    calls
      .slice(from)
      .filter(
        (call) =>
          call.name === 'uniform1i' &&
          (call.args[0] as { name?: string } | null)?.name === 'uOutputTransform',
      )
      .map((call) => call.args[1]);
  renderer.beginFrame([0, 0, 0]);
  const inFrame = calls.length;
  renderer.bindMeshPass(camera, env);
  renderer.fillPanel({ left: 0, top: 0, width: 10, height: 10 }, [0.5, 0.5, 0.5], 1);
  expect(grades(inFrame), 'inside the frame the resolve grades').toEqual([0, 0]);
  renderer.endFrame();
  const past = calls.length;
  renderer.bindMeshPass(camera, env);
  renderer.fillPanel({ left: 0, top: 0, width: 10, height: 10 }, [0.5, 0.5, 0.5], 1);
  expect(grades(past), 'past the present each pass grades itself').toEqual([1, 1]);
});

/*
 * **UNDER A TONE CURVE A PANEL IS ENCODED AND NOT TONE MAPPED, WHERE THE WORLD IS.** A panel's
 * colour was picked for the screen; put through `aces` with the world, a dark one was crushed to
 * black and white text came out grey. The mesh pass in the same frame keeps the curve, code 2.
 */
test('UNDER A TONE CURVE A PANEL IS ENCODED AND NOT TONE MAPPED, WHERE THE WORLD IS', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uOutputTransform'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ outputTransform: 'aces' }));
  const camera = new Camera();
  camera.updateMatrices(1);
  renderer.beginFrame([0, 0, 0]);
  const from = calls.length;
  renderer.bindMeshPass(camera, createEnvironment());
  renderer.fillPanel({ left: 0, top: 0, width: 10, height: 10 }, [0.5, 0.5, 0.5], 1);
  const grades = calls
    .slice(from)
    .filter(
      (call) =>
        call.name === 'uniform1i' &&
        (call.args[0] as { name?: string } | null)?.name === 'uOutputTransform',
    )
    .map((call) => call.args[1]);
  expect(grades).toEqual([2, 1]);
});

/*
 * **A PROBE'S FACE STAYS UNGRADED WHEN ITS CALLBACK BINDS THE MESH PASS**, which every bake's
 * callback does. The bake holds the grade at 0 because a probe stores radiance; `bindMeshPass` set
 * the frame's grade again on its first line, so a face drawn through it was graded after all and the
 * frame graded what it read of the cube a second time. Every grade a face uploads is 0 now, and the
 * frame's own comes back after.
 */
test('A PROBE FACE IS DRAWN UNGRADED THROUGH bindMeshPass, AND THE FRAME GRADES AFTER', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uOutputTransform'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 64 }));
  const env = createEnvironment();
  const grades = (from: number): unknown[] =>
    calls
      .slice(from)
      .filter(
        (call) =>
          call.name === 'uniform1i' &&
          (call.args[0] as { name?: string } | null)?.name === 'uOutputTransform',
      )
      .map((call) => call.args[1]);
  let inFace = 0;
  const start = calls.length;
  const baked = renderer.bakeReflectionProbe([0, 1, 0], [0, 0, 0], (camera) => {
    const from = calls.length;
    renderer.bindMeshPass(camera, env);
    expect(grades(from), 'a face binds the mesh pass ungraded').toEqual([0]);
    inFace++;
  });
  expect(baked && inFace, 'the bake must have drawn its faces').toBe(6);
  const camera = new Camera();
  camera.updateMatrices(1);
  const after = calls.length;
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  expect(grades(after).at(-1), 'the frame grades with its sRGB encode').toBe(1);
  expect(grades(start).length).toBeGreaterThan(6);
});

/**
 * **A point skin is posed by transform feedback into the mesh's own buffers, and every binding the
 * pose makes is undone**, because it runs between a frame's draws and a buffer left bound for
 * feedback while a draw reads it as vertices is an error WebGL2 raises at that draw. The twin of
 * the WebGPU test of the same subject.
 */
test('A POINT SKIN IS POSED INTO THE MESH BY TRANSFORM FEEDBACK, AND LEAVES NOTHING BOUND', () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = renderer.createMesh(GEOMETRY, { dynamic: true });
  const streams = mesh.streams;
  const skin = renderer.createPointSkin(mesh, {
    joints: new Float32Array(12),
    weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    points: new Float32Array(36),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  });
  const varyings = calls.find((call) => call.name === 'transformFeedbackVaryings');
  expect(varyings?.args.slice(1)).toEqual([['vPosition', 'vNormal'], gl.SEPARATE_ATTRIBS]);

  calls.length = 0;
  renderer.posePointSkin(skin, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 4, 5, 1]));
  const named = (name: string) => calls.filter((call) => call.name === name);
  expect(named('beginTransformFeedback').map((call) => call.args)).toEqual([[gl.POINTS]]);
  expect(named('drawArrays').map((call) => call.args)).toEqual([[gl.POINTS, 0, 3]]);
  expect(named('enable').map((call) => call.args[0])).toEqual([gl.RASTERIZER_DISCARD]);
  expect(named('disable').map((call) => call.args[0])).toEqual([gl.RASTERIZER_DISCARD]);
  const bases = named('bindBufferBase').map((call) => call.args.slice(1));
  expect(bases).toEqual([
    [0, streams?.positions],
    [1, streams?.normals],
    [0, null],
    [1, null],
  ]);
  const last = (name: string) => named(name).at(-1)?.args;
  expect(last('bindTransformFeedback')).toEqual([gl.TRANSFORM_FEEDBACK, null]);
  expect(last('bindVertexArray')).toEqual([null]);
  expect(last('useProgram')).toEqual([null]);
  /* Placed by joint 0, moved to (3, 4, 5): every point is there, at no distance from it. */
  expect(Array.from(mesh.bounds.min)).toEqual([3, 4, 5]);
  expect(Array.from(mesh.bounds.max)).toEqual([3, 4, 5]);

  expect(() =>
    renderer.createPointSkin(renderer.createMesh(GEOMETRY), {
      joints: new Float32Array(12),
      weights: new Float32Array(12),
      points: new Float32Array(36),
      normals: new Float32Array(9),
    }),
  ).toThrow(/dynamic: true/);
});

/**
 * **A material's tiled detail is uploaded, its array is what the model-map unit holds, and the next
 * frame's lit programs carry it**; beside another array in that slot it is refused, said once, and a
 * pass forgets it. The twin of the WebGPU test of the same subject.
 */
test("LAYS A MATERIAL'S DETAIL: ITS REGIONS UPLOADED, ITS ARRAY IN THE MODEL'S SLOT, AND A PASS FORGETS IT", () => {
  const { gl, canvas, calls } = recordingGl({ uniforms: ['uDetail'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const camera = new Camera();
  const env = createEnvironment();
  const image = { width: 4, height: 4 } as unknown as TexImageSource;
  const orm = renderer.createSurfaceTexture(image);
  const maps = renderer.createSurfaceTexture(image);
  const lastDetail = (): number[] =>
    Array.from(
      (calls
        .filter(
          (c) =>
            c.name === 'uniform4fv' && (c.args[0] as { name?: string } | null)?.name === 'uDetail',
        )
        .at(-1)?.args[1] as Float32Array | undefined) ?? [],
    );
  const onModelUnit = (): unknown => {
    let active = -1;
    let bound: unknown = undefined;
    for (const call of calls) {
      if (call.name === 'activeTexture') active = call.args[0] as number;
      if (call.name === 'bindTexture' && active === gl.TEXTURE0 + MODEL_MAP_TEXTURE_UNIT) {
        bound = call.args[1];
      }
    }
    return bound;
  };
  const detail = { maps, regionLayer: 1, regions: [{ normalLayer: 0, repeat: 8 }] };
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({ orm, detail });
  expect(lastDetail().slice(0, 12)).toEqual([1, 1, 0, 0, 0, -1, 1, 1, 8, 8, 0, 0]);
  expect(onModelUnit(), 'the detail array').toBe((maps as unknown as { texture: unknown }).texture);

  /* The next frame's lit programs are compiled with the switch on. */
  calls.length = 0;
  renderer.beginFrame([0, 0, 0]);
  const sources = calls.filter((c) => c.name === 'shaderSource').map((c) => String(c.args[1]));
  expect(sources.some((source) => source.includes('const bool SURFACE_DETAIL = true;'))).toBe(true);
  renderer.endFrame();

  /* Beside a model map that is another array, drawn without, and said once. */
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const other = renderer.createSurfaceTexture(image);
  renderer.bindMeshPass(camera, env);
  renderer.setMaterial({ orm, modelMap: other, detail });
  renderer.setMaterial({ orm, modelMap: other, detail });
  expect(lastDetail()[0], 'no regions').toBe(0);
  expect(warn).toHaveBeenCalledTimes(1);
  /* Beside a model map that is its own array, laid. */
  renderer.setMaterial({ orm, modelMap: maps, detail });
  expect(lastDetail()[0]).toBe(1);
  warn.mockRestore();
  renderer.bindMeshPass(camera, env);
  expect(lastDetail()).toEqual(new Array(132).fill(0));
});

test("REFUSES A MATERIAL'S DETAIL ON A PART WITH NO ROOM FOR ITS THIRTY-THREE VECTORS, IN WORDS", () => {
  const { canvas, calls } = recordingGl({
    uniforms: ['uDetail'],
    fragmentUniformVectors: NO_ROOM,
    refuseLinkAbove: NO_ROOM,
  });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const image = { width: 4, height: 4 } as unknown as TexImageSource;
  const maps = renderer.createSurfaceTexture(image);
  renderer.bindMeshPass(new Camera(), createEnvironment());
  renderer.setMaterial({ detail: { maps, regions: [{ normalLayer: 0, repeat: 8 }] } });
  const detailWarnings = warn.mock.calls.filter((c) => String(c[0]).includes('detail'));
  warn.mockRestore();
  expect(detailWarnings).toHaveLength(1);
  expect(String(detailWarnings[0]?.[0])).toContain('thirty-three fragment uniform vectors');
  const uploads = calls.filter(
    (c) => c.name === 'uniform4fv' && (c.args[0] as { name?: string } | null)?.name === 'uDetail',
  );
  const last = uploads.at(-1);
  expect(last, 'uDetail uploaded').toBeDefined();
  expect((last?.args[1] as Float32Array | undefined)?.[0], 'drawn without').toBe(0);
});

/**
 * A run of like draws is one draw, and until its program is built it is the same draws with nothing set
 * again between them. See `drawRun.ts`.
 */
test('A RUN OF ONE MESH SETS ITS STATE ONCE, AND IS ONE DRAW ONCE ITS PROGRAM IS BUILT', () => {
  const { gl, canvas, calls } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mesh = new Mesh(gl, GEOMETRY);
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const count = (from: number, name: string): number =>
    calls.slice(from).filter((call) => call.name === name).length;
  /** A frame of `draws` of one mesh, and where its calls began. */
  const frame = (draws: number): number => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    const from = calls.length;
    for (let i = 0; i < draws; i++) {
      renderer.drawMesh(mesh, mat4.fromTranslation(mat4.create(), [i, 0, 0]));
    }
    expect(calls.length, 'nothing is drawn while more may follow').toBe(from);
    madeBy(renderer);
    return from;
  };

  const short = frame(5);
  expect(count(short, 'drawElements')).toBe(5);
  expect(count(short, 'uniformMatrix4fv'), 'a placement each').toBe(5);
  expect(count(short, 'useProgram'), 'one program for them all').toBe(1);
  expect(count(short, 'bindVertexArray')).toBe(1);
  expect(renderer.frameBudget.lines.find((line) => line.name === 'draws')?.used).toBe(5);

  /* Long enough to be worth a program, which is started and not waited for. */
  expect(count(frame(100), 'drawElements')).toBe(100);
  for (let i = 0; i < 62; i++) renderer.endFrame();
  const gathered = frame(100);
  expect(count(gathered, 'drawElements')).toBe(0);
  expect(count(gathered, 'drawElementsInstanced')).toBe(1);
  expect(renderer.frameBudget.lines.find((line) => line.name === 'draws')?.used).toBe(1);

  /* And a material between two of them is two runs, each under its own. */
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  const from = calls.length;
  for (let i = 0; i < 20; i++) renderer.drawMesh(mesh, mat4.create());
  renderer.setMaterial({ roughnessScale: 0.2 });
  expect(count(from, 'drawElementsInstanced'), 'made before the material changes').toBe(1);
  for (let i = 0; i < 20; i++) renderer.drawMesh(mesh, mat4.create());
  madeBy(renderer);
  expect(count(from, 'drawElementsInstanced')).toBe(2);
});

const CULL_FACE = 0x0b44;

/** Whether culling was on at each draw of a recording, in the order they were made. */
function cullingAtDraws(
  calls: readonly { name: string; args: unknown[] }[],
): { draw: string; culled: boolean }[] {
  const out: { draw: string; culled: boolean }[] = [];
  let culled = true;
  for (const { name, args } of calls) {
    if (args[0] === CULL_FACE && (name === 'enable' || name === 'disable'))
      culled = name === 'enable';
    if (name.startsWith('draw') && name !== 'drawBuffers') out.push({ draw: name, culled });
  }
  return out;
}

test('A PASS FROM OUTSIDE CANNOT LEAVE THE WORLD DRAWN INSIDE AND OUT: what it borrowed is taken back', () => {
  const { canvas, calls } = recordingGl({});
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: false }));
  const gl = (renderer as unknown as { gl: WebGL2RenderingContext }).gl;
  const mesh = new Mesh(gl, GEOMETRY);
  const careless = renderer.registerPass({
    label: 'careless',
    prepare: () => gl.disable(CULL_FACE),
    draw: () => gl.disable(CULL_FACE),
  });
  const world = (): void => {
    renderer.drawMesh(mesh, mat4.create() as Float32Array);
  };
  calls.length = 0;
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(new Camera(), createEnvironment());
  world();
  renderer.drawPass(careless);
  renderer.bindMeshPass(new Camera(), createEnvironment());
  world();
  renderer.endFrame();
  const drawn = cullingAtDraws(calls);
  expect(drawn.length).toBeGreaterThanOrEqual(2);
  expect(drawn.every((one) => one.culled)).toBe(true);
});

test('THE SKY IS DRAWN WHEREVER IT IS ASKED FOR: one triangle over a picture has no back to be culled', () => {
  const { canvas, calls } = recordingGl({});
  const renderer = new Renderer(canvas, resolveRenderQuality({ screenEffects: false }));
  const sky = {
    top: [0.2, 0.4, 0.8],
    horizon: [0.6, 0.7, 0.9],
    deep: [0.05, 0.05, 0.1],
    sunDir: [0, 1, 0],
    sunColor: [1, 1, 0.9],
    sunAngularRadius: 0.005,
    moonDir: [0, -1, 0],
    moonColor: [0.5, 0.5, 0.6],
    moonAngularRadius: 0.005,
    moonPhase: 0.5,
    nightFactor: 0,
    cloudOffsetX: 0,
    cloudOffsetZ: 0,
  } as never;
  renderer.beginFrame([0, 0, 0]);
  calls.length = 0;
  renderer.drawSky(new Camera(), sky, createEnvironment());
  /* In a mirror and in a probe's face front and back change places, so with culling on it would be thrown away there. */
  expect(cullingAtDraws(calls)).toEqual([{ draw: 'drawArrays', culled: false }]);
  expect(calls.filter((one) => one.args[0] === CULL_FACE).at(-1)?.name).toBe('enable');
});

test('THE SKY IN A PROBE IS THE RIGHT WAY UP: a pixel of a stored face looks where the meshes of that face were put', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uInvViewProj', 'uViewProj'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ reflectionProbeSize: 16 }));
  const sky = {
    top: [0, 0, 1],
    horizon: [1, 1, 1],
    deep: [0, 0, 0],
    sunDir: [0, 1, 0],
    sunColor: [1, 1, 1],
    sunAngularRadius: 0.005,
    moonDir: [0, -1, 0],
    moonColor: [1, 1, 1],
    moonAngularRadius: 0.005,
    moonPhase: 0.5,
    nightFactor: 0,
    cloudOffsetX: 0,
    cloudOffsetZ: 0,
  } as never;
  calls.length = 0;
  renderer.bakeReflectionProbe([0, 1.6, 0], [0, 0, 0], (eye) => {
    renderer.bindMeshPass(eye, createEnvironment());
    renderer.drawSky(eye, sky, createEnvironment());
  });
  const sent = (name: string): Float32Array[] =>
    calls
      .filter(
        (one) =>
          one.name === 'uniformMatrix4fv' &&
          (one.args[0] as { name?: string } | null)?.name === name,
      )
      .map((one) => one.args[2] as Float32Array);
  const back = sent('uInvViewProj')[0];
  if (back === undefined) throw new Error('The sky was told no way back.');
  /* The first face looks along +X. Its highest stored row is its lowest pixel, so the top of the picture looks down. */
  const at = (y: number): number => {
    const [wy, w] = [1, 3].map(
      (row) =>
        (back[4 + row] as number) * y + (back[8 + row] as number) + (back[12 + row] as number),
    ) as [number, number];
    return wy / w - 1.6;
  };
  expect(at(1)).toBeLessThan(0);
  expect(at(-1)).toBeGreaterThan(0);
});

/*
 * **A material's mirror is the frame's picture and nobody else's** on this backend too, where reading a
 * texture that is being drawn into is a feedback loop, refused a draw at a time. And it is light: the
 * pass is never graded, on a target whose own curve the GPU lays on and takes off.
 */
test('A FLAT MIRROR IS BOUND WHERE THE FRAME DRAWS IT AND NOT IN ITS OWN PASS ON WEBGL2', () => {
  const { canvas, calls } = recordingGl({ uniforms: ['uMirror', 'uOutputTransform'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const mirror = renderer.createMirror();
  const mesh = renderer.createMesh(
    new MeshBuilder().addBox([0, 0, 0], [1, 1, 1], [1, 1, 1]).build(),
  );
  const env = createEnvironment();
  const camera = new Camera();
  camera.position[1] = 2;
  camera.updateMatrices(2);
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const last = (name: string, uniform: string): unknown =>
    calls
      .filter(
        (call) =>
          call.name === name && (call.args[0] as { name?: string } | null)?.name === uniform,
      )
      .at(-1)?.args[1];
  const strength = (): number => (last('uniform4fv', 'uMirror') as Float32Array)[6] as number;
  const world = (from: Camera): void => {
    renderer.bindMeshPass(from, env);
    renderer.setMaterial({ mirror: { of: mirror, strength: 0.5 } });
    renderer.drawMesh(mesh, identity);
  };
  for (let frame = 0; frame < 2; frame++) {
    renderer.beginFrame([0, 0, 0]);
    let inside: unknown[] = [];
    const plane = { point: [0, 0, 0], normal: [0, 1, 0] } as const;
    const drew = renderer.drawMirror(mirror, camera, plane, [0, 0, 0], (from) => {
      world(from);
      inside = [strength(), last('uniform1i', 'uOutputTransform')];
    });
    expect(drew).toBe(true);
    expect(inside, 'its own pass, ungraded').toEqual([0, 0]);
    world(camera);
    expect(strength(), 'the frame').toBe(0.5);
    renderer.endFrame();
  }
  renderer.disposeMirror(mirror);
});

/**
 * **A material costs a write in the program that draws it and in no other.** Written into every lit program as it was set,
 * it cost a game of people a dozen times itself, and was most of what a phone's processor did in a frame.
 */
test('A MATERIAL IS WRITTEN INTO THE PROGRAMS THAT DRAW, once each, and into none that does not', () => {
  const { gl, canvas, calls } = recordingGl({ uniforms: ['uOrmScale'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ leanShaders: false }));
  const mesh = new Mesh(gl, GEOMETRY);
  const batch = renderer.createInstanced(mesh, 1);
  const placed = createMeshInstances(1);
  placed.count = 1;
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  const roughnesses = (from: number): number[] =>
    calls
      .slice(from)
      .filter((c) => (c.args[0] as { name?: string } | null)?.name === 'uOrmScale')
      .map((c) => (c.args[1] as Float32Array)[1] as number);
  /* Two frames, for the batch's program to have been drawn with. */
  for (let frame = 0; frame < 2; frame++) {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    renderer.uploadInstanced(batch, placed);
    renderer.drawInstanced(batch, placed);
    renderer.endFrame();
  }
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  const start = calls.length;
  for (const roughnessScale of [0.25, 0.5, 0.75]) renderer.setMaterial({ roughnessScale });
  expect(roughnesses(start).length, 'three materials, the plain program alone').toBe(3);
  const drawn = calls.length;
  renderer.drawInstanced(batch, placed);
  renderer.drawInstanced(batch, placed);
  expect(roughnesses(drawn), 'and the batch`s once, of the last').toEqual([0.75]);
});

test('AN OVERLAY LAID AFTER THE MATERIAL REACHES A BATCH AS WELL, with no other material set between', () => {
  const { gl, canvas, calls } = recordingGl({ uniforms: ['uOverlay'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({}));
  const batch = renderer.createInstanced(new Mesh(gl, GEOMETRY), 1);
  const placed = createMeshInstances(1);
  placed.count = 1;
  const camera = new Camera();
  camera.updateMatrices(16 / 9);
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, createEnvironment());
  renderer.uploadInstanced(batch, placed);
  renderer.setMaterial({ roughnessScale: 0.5 });
  renderer.drawInstanced(batch, placed);
  renderer.setSurfaceOverlay({ rim: { colour: [1, 0, 0], intensity: 0.75 } });
  const start = calls.length;
  renderer.drawInstanced(batch, placed);
  const told = calls
    .slice(start)
    .filter(
      (c) =>
        c.name === 'uniform4fv' && (c.args[0] as { name?: string } | null)?.name === 'uOverlay',
    );
  expect(told).toHaveLength(1);
});

/* The other backend loses such a frame whole, and here a canvas is emptied by being given a size. */
test('A RESIZE ASKED FOR INSIDE A FRAME IS THE NEXT FRAME`S', () => {
  const { canvas } = recordingGl();
  const renderer = new Renderer(canvas, resolveRenderQuality({ maxDevicePixelRatio: 1 }));
  const box = canvas as unknown as { clientWidth: number; clientHeight: number };
  renderer.resize();
  const was = canvas.width;
  renderer.beginFrame([0, 0, 0]);
  box.clientWidth = was * 2;
  renderer.setMaxDrawingBufferPixels(1000);
  renderer.resize();
  expect(canvas.width).toBe(was);
  renderer.endFrame();
  renderer.beginFrame([0, 0, 0]);
  expect(canvas.width).not.toBe(was);
  renderer.endFrame();
});

/** See `imageWays.ts`: a phone whose surface pictures reached the shader at 0.70 of what they are. */
test('A RENDERER MADE BY THE FACTORY SENDS PICTURES THE WAY ITS DEVICE READS THEM RIGHT, and says so once', async () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const way = { bytes: false, anisotropy: true, chain: false, smooth: true };
  const { canvas, calls } = recordingGl();
  const renderer = await Renderer.create(canvas, resolveRenderQuality({}), async () => ({
    way,
    fault: 'surface pictures read at 0.70',
  }));
  expect(renderer.imageFault).toBe('surface pictures read at 0.70');
  expect(warned.mock.calls.flat().filter((said) => String(said).includes('0.70'))).toHaveLength(1);
  const before = calls.filter((call) => call.name === 'generateMipmap').length;
  renderer.createSurfaceTexture({ width: 4, height: 4 } as unknown as ImageBitmap);
  expect(calls.filter((call) => call.name === 'generateMipmap')).toHaveLength(before);
  warned.mockRestore();

  const usual = recordingGl();
  const other = await Renderer.create(usual.canvas, resolveRenderQuality({}));
  expect(other.imageFault).toBe('');
  const chains = usual.calls.filter((call) => call.name === 'generateMipmap').length;
  other.createSurfaceTexture({ width: 4, height: 4 } as unknown as ImageBitmap);
  expect(usual.calls.filter((call) => call.name === 'generateMipmap')).toHaveLength(chains + 1);
});

/*
 * As its twin on WebGPU. With the surface in the depth, whatever is seen through it and drawn after it was refused: a lamp's
 * beam under a lake was there on one backend and gone on the other.
 */
test('WATER LEAVES THE DEPTH AS IT FOUND IT, so that a beam behind it can still be drawn', () => {
  const { gl, canvas, calls } = recordingGl({ extensions: ['EXT_color_buffer_float'] });
  const renderer = new Renderer(canvas, resolveRenderQuality({ water: true }));
  const water = renderer.createWater(4);
  const camera = new Camera();
  camera.position[1] = 2;
  camera.updateMatrices(16 / 9);
  const env = createEnvironment();
  renderer.beginFrame([0, 0, 0]);
  renderer.bindMeshPass(camera, env);
  calls.length = 0;
  const pool = { centreX: 0, centreZ: 0, halfWidth: 3, halfDepth: 3 };
  for (const bounds of [undefined, pool])
    renderer.drawWater(
      water,
      camera,
      0,
      { level: 0, deepColor: [0, 0, 0], shallowColor: [0, 0, 0], ...(bounds && { bounds }) },
      env,
    );
  let [writes, tests] = [true, true];
  const sheets: [boolean, boolean][] = [];
  for (const { name, args } of calls) {
    if (name === 'depthMask') writes = args[0] === true;
    if (args[0] === gl.DEPTH_TEST && (name === 'enable' || name === 'disable'))
      tests = name === 'enable';
    if (name === 'drawElements') sheets.push([writes, tests]);
  }
  expect(sheets, 'held to what stands before it, and in nobody else’s way').toEqual([
    [false, true],
    [false, true],
  ]);
  expect([writes, tests], 'and left as it was').toEqual([true, true]);
});

/* As its twin on WebGPU. By the still level alone, an eye in a trough had the sky of one under water over a sea it looked down on. */
test('AN EYE GOES INTO THE WATER WHERE THE WAVES HAVE IT, from the frame after they were drawn, and where a game says it is', () => {
  const surfaceFor = (surfaceY: number): number[] => {
    const { gl, canvas, calls } = recordingGl({ uniforms: ['uUnderwater'] });
    const renderer = new Renderer(canvas, resolveRenderQuality({ water: true }));
    /* Cells two hands wide, where the sheet is the wave itself. */
    const water = renderer.createWater(160, 40);
    const mesh = new Mesh(gl, GEOMETRY);
    const camera = new Camera();
    camera.position[0] = 3;
    camera.position[1] = 2;
    camera.updateMatrices(16 / 9);
    const env = createEnvironment({
      underwater: { surfaceY, color: [0, 0, 0], fogDensity: 0.1, transitionDepth: 50 },
    });
    const body: WaterBody = {
      level: -1,
      deepColor: [0, 0, 0],
      shallowColor: [0, 0, 0],
      agitation: 1,
    };
    const said: number[] = [];
    for (let frame = 0; frame < 2; frame += 1) {
      renderer.beginFrame([0, 0, 0]);
      calls.length = 0;
      renderer.bindMeshPass(camera, env);
      renderer.drawMesh(mesh, mat4.create());
      madeBy(renderer);
      const told = calls.filter(
        (c) =>
          c.name === 'uniform4fv' &&
          (c.args[0] as { name?: string } | null)?.name === 'uUnderwater',
      );
      /* How far in it is, over a hundred metres of crossing, says where the surface is held to be. */
      const [isIn = Number.NaN] = (told.at(-1)?.args[1] as Float32Array | undefined) ?? [];
      said.push(isIn * 100 - 50 + 2);
      renderer.drawWater(water, camera, 4, body, env, 2, 0);
      renderer.endFrame();
    }
    return said;
  };
  const wave = wavePointAt(3, 0, 4, 1, 0, 1.35, createWavePoint()).height;
  expect(Math.abs(wave), 'or this says nothing').toBeGreaterThan(0.05);
  expect(surfaceFor(-1)).toEqual([expect.closeTo(-1, 4), expect.closeTo(-1 + wave, 2)]);
  expect(surfaceFor(-0.6), 'waves of its own, which it is not given twice').toEqual([
    expect.closeTo(-0.6, 4),
    expect.closeTo(-0.6, 4),
  ]);
});
