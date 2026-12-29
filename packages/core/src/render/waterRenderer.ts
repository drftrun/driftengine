import { createResolvedLiquid, resolveLiquid } from './liquid.ts';
import type { Liquid } from './liquid.ts';
import { WATER_LAMPS_UNIT, WATER_SUN_UNIT } from './lightBudget.ts';
import { bindSunShade, createSunShade } from './sunShade.ts';
import { bindWaterShade, createWaterShade, type WaterShading } from './waterShade.ts';
import type { ReadonlyMat4 } from 'gl-matrix';

import type { DryHulls } from './dryHulls.ts';
import type { WaterEdge } from './waterEdge.ts';
import { OCEAN_DETAIL_TILE, makeOceanDetail } from './oceanDetail.ts';
import { RIPPLE_STEEPEST } from './ripples.ts';
import type { RippleField } from './ripples.ts';
import type { FrameView } from './frameView.ts';
import type { Vec3 } from '../math/color.ts';
import { compileProgram, uniformLocations } from './shader.ts';
import { PATCH_RESOLUTION, buildUnitSheet, buildWaterGrid } from './waterGrid.ts';
import { WATER_FRAG, WATER_VERT } from './shaders/water.ts';
import { ATMOSPHERE_UNIFORMS, bindAtmosphere } from './atmosphere.ts';
import type { Atmosphere } from './atmosphere.ts';
import type { PlanarReflection } from './planarReflection.ts';
import { POINT_LIGHT_UNIFORMS, bindPointLights } from './lightBudget.ts';
import type { PointLightSet } from './lightBudget.ts';
import { DEFAULT_RENDER_QUALITY } from './renderQuality.ts';
import type { WaterEdges } from './renderQuality.ts';
import { createResolvedWater, resolveWater, waterAppearance } from './waterDraw.ts';
import type { ResolvedWater } from './waterDraw.ts';
import { createResolvedWaterEdge, resolveWaterEdge, screenOfPicture } from './waterEdge.ts';
import { blendCovering, blendKeeping, endBlend } from './sceneCoverage.ts';
import { WEATHER_FLOATS } from './surfaceScene.ts';
import { FULLSCREEN_VERT } from './shaders/fullscreen.ts';
import { WATER_WET_FRAG } from './shaders/waterWet.ts';
import type { OverEye } from './waveOverEye.ts';

/**
 * An endless wave surface. Game-agnostic: it takes a height, colours and a
 * lighting environment, and knows nothing about what the water is for.
 *
 * The mesh is a fixed grid that follows the camera and is snapped to whole
 * cells in the vertex shader, so a bounded vertex budget covers an unbounded
 * ocean without the surface sliding underfoot. Displacement is Gerstner, so
 * crests are sharp and troughs broad rather than a rolling sine blanket.
 */
/** The shared binders' names, of which water reads some: see `uniformLocations`'s `written`. */
const SHARED_WRITES: readonly string[] = [...POINT_LIGHT_UNIFORMS, ...ATMOSPHERE_UNIFORMS];

/**
 * A body of water: the sea, a fountain's basin, a tank, a puddle.
 *
 * One description and one material for all of them. The sea is not a special
 * case with a shader of its own — it is this, unbounded and dense, and a
 * fountain is this, bounded and clear. The first attempt gave a basin its own
 * faked surface, and the correction was the right one: water should be a single
 * configurable concept — density, visibility, up to fully transparent — rather
 * than a trick per body of water. The sea is water too, and it gets the same
 * reusable component with the same abilities.
 *
 * So every body gets the waves, the Fresnel, the specular, the fog and the
 * planar reflection, and differs only in these numbers.
 */
export interface WaterBody {
  /** Resting height of the surface. */
  level: number;
  deepColor: Vec3;
  shallowColor: Vec3;
  /**
   * How much of what lies beneath it the water hides, looked straight down,
   * 0 to 1. A sea hides its own floor; a fountain shows the tiles at the bottom
   * of it; zero is glass. Only this end is configurable — at a grazing angle
   * every water surface goes reflective, which is Fresnel rather than a property
   * of the liquid.
   */
  density?: number;
  /** The surface's overall visibility, 0 to 1. Zero draws nothing. */
  visibility?: number;
  /**
   * How much it mirrors regardless of viewing angle, 0 to 1.
   *
   * Zero is physics — reflection by Fresnel alone, which is what an ocean does and
   * what leaves a basin looking blank from directly above, since at that angle the
   * Fresnel term is a few percent. A pool is looked *into*, so it is allowed to
   * cheat; the sea is not, and keeps zero.
   */
  mirror?: number;
  /**
   * How built-up its waves are, as a multiple of what the wind is doing.
   *
   * One is the open sea. A basin wants a fraction of it: the same wave field at
   * a scale where it reads as a surface breathing rather than as a swell rolling
   * through somebody's fountain.
   */
  waveScale?: number;
  /**
   * How rough its surface is against what the wind makes of it: the fine waves of `oceanDetail.ts` are scaled by it. 0 is a
   * mirror whatever the wind, 1 is the wind's own sea, and more a sea in a gale. Absent is 1.
   */
  chop?: number;
  /**
   * What it is where it is no water: oil, tar, mud, lava. Absent, water. `LIQUIDS` has whole bodies by name:
   * `{ level: 0.4, ...LIQUIDS.oil }`. See `liquid.ts`.
   */
  liquid?: Liquid;
  /**
   * How worked-up this body is on its own, 0 to 1, ignoring the wind entirely.
   *
   * For water the weather cannot reach: a cistern, a flooded corridor, a tank. Zero is
   * as near still as this surface goes — never glass, because dead-flat water reads as a
   * mirror rather than as calm — and one matches a fully developed sea.
   *
   * Omitted, the body takes its state from the wind it is drawn with, which is what an
   * ocean, a lake or a fountain in a courtyard should do.
   */
  agitation?: number;

  /**
   * A bounded body: where it is, how far it reaches along each of its own axes, and which way
   * those axes point.
   *
   * Omitted, the body is the endless ocean — the camera-following sheet the sea has always been.
   * Given, it is a fixed rectangle of water sitting exactly where it was put.
   *
   * **It was a centre and one half-extent until 2026-08-28, and a square cannot bound a channel.**
   * Reported from outside: a 3 by 21 metre ditch bounded by the square that contains it floods
   * eighteen metres of field either side, so the workaround was a single *unbounded* body at the
   * ditches' water level with the world's whole ground raised above it — a technically flooded
   * world, held up by a rule nobody can see, that nothing anywhere may be drawn below the water
   * line. It cost that consumer one bug already: a distant ground plane 1.6 m down, correct for its
   * own reasons, put the village in a lake.
   *
   * **What this cannot do is bend.** A canal that turns is one body per straight run, and where two
   * runs meet at a corner their sheets overlap and the blend doubles there. That is cheap to place
   * and honest about what it draws; **what would change it** is a consumer measuring that seam as
   * the problem, which is the day `bounds` grows a polyline and a width.
   */
  bounds?: WaterBounds;
  /**
   * Hulls floating in it, whose insides its surface is not drawn in: see `dryHulls.ts`. Written in place each frame by
   * whoever draws the boats. Absent or empty, nothing is left out.
   */
  dry?: DryHulls;
  /**
   * What things crossing it have done to it: rings, wakes and foam (`ripples.ts`). Written by whoever moves things through
   * the water, read as a texture where its revision says it changed. Absent, the surface is the waves' alone.
   */
  ripples?: RippleField;
  /**
   * What it does where it meets things: the film its waves run up them, the foam that leaves, the band they have wetted and
   * the soft line of a shallow edge. `{}` is all of it as its own waves make it. Absent, it meets them in a straight line.
   * See `waterEdge.ts`, and `RenderQuality.waterEdges` for what it costs.
   */
  edge?: WaterEdge;
}

/**
 * Where a bounded body sits, how far it reaches and which way it faces.
 *
 * **Extents are measured along the body's own axes**, `x` across and `z` along `forward`, which is
 * how `addOrientedBox` measures a box: one convention for an oriented thing in this engine, so a
 * reader who has met one has met both.
 */
export interface WaterBounds {
  centreX: number;
  centreZ: number;
  /**
   * Half-extent along both axes, metres: the shorthand for a square.
   *
   * A pool, a tank and a puddle are square often enough to be worth one number, and this is that
   * number. `halfX` and `halfZ` override it **per axis**, so `{ halfM: 9, halfX: 2 }` is two metres
   * across and nine along. The cost is two ways to say one square; the rule is stated here and
   * applied in exactly one place, `resolveWater`.
   */
  halfM?: number;
  /** Half-extent across the body, metres. A channel is narrow in this one. */
  halfX?: number;
  /** Half-extent along `forward`, metres. A channel is long in this one. */
  halfZ?: number;
  /**
   * Which way the body's own +z points, in world XZ. Unset, it points along world +z.
   *
   * **A direction and not an angle**, because a consumer bounding a channel, a ditch or a gutter
   * arrives holding the direction the run takes — from a road graph, a spline's tangent, two
   * endpoints — and converting that to radians and back is arithmetic nobody needs. It is
   * normalised on the way in, so a length here is not a scale, and a direction of no length at all
   * is read as unturned instead of producing a sheet at NaN.
   */
  forwardX?: number;
  forwardZ?: number;
}

/** @deprecated The old name for an unbounded {@link WaterBody}. */
export type WaterSettings = WaterBody;

/** What a draw needs of the renderer to have an edge: the depth of the opaque world, and how to read it. */
export interface WaterBehind {
  quality: WaterEdges;
  /** The camera's own, and not one corrected for this context's depth. */
  viewProjection: ReadonlyMat4;
  reversed: boolean;
  width: number;
  height: number;
  /** A copy of the depth as it stands, or null where none can be had. Asked only where it will be read. */
  take(): WebGLTexture | null;
  /** And of the picture, for the world above as waves bend it from below. */
  takePicture(): WebGLTexture | null;
}

interface WetPass {
  readonly program: WebGLProgram;
  readonly uniforms: Record<string, WebGLUniformLocation>;
  readonly vao: WebGLVertexArrayObject;
}

/** Weather's rows where there is none of it. */
const NO_WEATHER = new Float32Array(WEATHER_FLOATS);

/** Water on WebGL2: the sea's sheet, the unit sheet every bounded body is drawn from, and the pass over what they wet. */
export class WaterRenderer {
  private readonly program: WebGLProgram;
  private readonly uniforms: Record<string, WebGLUniformLocation>;
  /** The ripples' texture, made the first time a body brings some, and the revision last written to it. */
  private ripples: {
    readonly texture: WebGLTexture;
    readonly cells: number;
    revision: number;
  } | null = null;
  /** The sea's fine waves, made the first time water is drawn. */
  private detail: WebGLTexture | null = null;
  private readonly vao: WebGLVertexArrayObject;
  /** A unit sheet, scaled per draw: every bounded body shares this one mesh. */
  private readonly patchVao: WebGLVertexArrayObject;
  private readonly patchIndexCount: number;
  private readonly buffers: WebGLBuffer[] = [];
  private indexCount: number;
  private cellSize: number;
  private nearHalfExtent: number;
  private farHalfExtent: number;
  /** Cells per side of the near sheet, as it was last built. */
  resolution: number;
  /**
   * Whether this body was made without a resolution of its own, and so follows `RenderQuality.waterResolution` when it
   * changes while the game runs: the renderer builds its grid again before the next draw. The grid is geometry and holds
   * no state, so the waves carry on as they were.
   */
  followsProfile = false;
  private readonly nearExtent: number;
  private readonly farExtent: number;
  /** Set by the renderer from its quality at each draw, so a change reaches water already made. */
  reflectionFilterTaps: number;
  /** Refilled per draw rather than allocated; see `createResolvedWater`. */
  /** Where the body last drawn lies, and how built up its sea is. */
  readonly laid = createResolvedWater();
  private readonly edge = createResolvedWaterEdge();
  private wet: WetPass | null = null;

  /**
   * @param resolution cells per side of the wave-bearing near sheet.
   * @param nearExtent total width of that sheet, in world metres.
   * @param farHalfExtent how far the flat skirt carries the ocean out. There is
   *   no point setting this far beyond the camera's far plane — geometry past it
   *   is clipped, not drawn — so this only has to outrun the fog. See
   *   `buildWaterGrid` for why these are two meshes and not one.
   */
  constructor(
    gl: WebGL2RenderingContext,
    resolution = 128,
    nearExtent = 500,
    farHalfExtent = 4000,
    reflectionFilterTaps = DEFAULT_RENDER_QUALITY.waterReflectionFilterTaps,
  ) {
    this.program = compileProgram(gl, WATER_VERT, WATER_FRAG, 'water');
    /* The lamps without a fixture's profile, cookie or size, which `WATER_LAMPS_GLSL` says it leaves out. */
    this.uniforms = uniformLocations(gl, this.program, 'waterRenderer', undefined, SHARED_WRITES);
    this.reflectionFilterTaps = reflectionFilterTaps;
    this.resolution = resolution;
    this.nearExtent = nearExtent;
    this.farExtent = farHalfExtent;

    const grid = buildWaterGrid(resolution, nearExtent, farHalfExtent);
    // Exactly the near cell size: snapping by anything else re-samples the wave
    // field as the camera moves, which reads as the surface swimming.
    this.cellSize = grid.cellSize;
    this.nearHalfExtent = grid.nearHalfExtent;
    this.farHalfExtent = grid.farHalfExtent;
    const indices = grid.indices;
    this.indexCount = indices.length;

    const vao = gl.createVertexArray();
    if (vao === null) throw new Error('WaterRenderer: createVertexArray failed');
    this.vao = vao;
    gl.bindVertexArray(vao);

    const gridBuffer = gl.createBuffer();
    if (gridBuffer === null) throw new Error('WaterRenderer: createBuffer failed');
    this.buffers.push(gridBuffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, grid.offsets, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const indexBuffer = gl.createBuffer();
    if (indexBuffer === null) throw new Error('WaterRenderer: createBuffer failed');
    this.buffers.push(indexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    /*
     * And the unit sheet every bounded body is drawn from. One mesh in [-1, 1],
     * scaled by the body's own half-extent in the vertex shader — so a fountain
     * costs a uniform rather than a mesh, and a hundred puddles cost the same.
     */
    const patch = buildUnitSheet(PATCH_RESOLUTION);
    this.patchIndexCount = patch.indices.length;
    const patchVao = gl.createVertexArray();
    if (patchVao === null) throw new Error('WaterRenderer: createVertexArray failed');
    this.patchVao = patchVao;
    gl.bindVertexArray(patchVao);
    const patchGrid = gl.createBuffer();
    if (patchGrid === null) throw new Error('WaterRenderer: createBuffer failed');
    this.buffers.push(patchGrid);
    gl.bindBuffer(gl.ARRAY_BUFFER, patchGrid);
    gl.bufferData(gl.ARRAY_BUFFER, patch.offsets, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const patchIndices = gl.createBuffer();
    if (patchIndices === null) throw new Error('WaterRenderer: createBuffer failed');
    this.buffers.push(patchIndices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, patchIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, patch.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  /**
   * Draw the surface. Call *after* the sky: it is occluded by geometry in front
   * of it, but its far edge fades out, and that fade needs the sky already behind
   * it to blend into.
   *
   * **It leaves the depth as it was**, as on WebGPU: with the surface in it, a beam,
   * smoke or sparks behind the water and drawn after it were refused. What that gives
   * up is the depth keeping one wave behind another, which the order the sheet is
   * drawn in does instead: see `buildWaterGrid`.
   */
  draw(
    gl: WebGL2RenderingContext,
    camera: FrameView,
    seconds: number,
    settings: WaterBody,
    directionalDir: Vec3,
    directionalColor: Vec3,
    ambient: Vec3,
    atmosphere: Atmosphere,
    over: boolean | OverEye,
    reflection: PlanarReflection | null,
    lights: PointLightSet | null = null,
    lightFalloff: 'smooth' | 'inverseSquare' = 'smooth',
    windX = 0,
    windZ = 0,
    outputTransform = 0,
    outputExposure = 1,
    behind: WaterBehind | null = null,
    /** What stands before the sun and the lamps. Absent, nothing does. */
    shading: WaterShading | null = null,
  ): void {
    /* A thick liquid is water at another pace, in everything that moves by the clock. */
    const timeSeconds = seconds * resolveLiquid(settings, this.liquid).pace;
    /*
     * Where the sheet is laid, and how far one unit of it reaches. The ocean
     * snaps to whole cells under the camera — anything else re-samples the wave
     * field as it moves, which reads as the surface swimming — and a bounded body
     * simply sits where it was put. Laid and settled in `waterDraw.ts`, so both
     * backends get the same sea.
     */
    const w = resolveWater(
      settings,
      camera.position[0] ?? 0,
      camera.position[2] ?? 0,
      this.cellSize,
      this.nearHalfExtent,
      this.farHalfExtent,
      windX,
      windZ,
      this.laid,
    );
    /* Its edge, where it has one, and the depth of what stands in it, copied only once something will read it. */
    const { edge } = this;
    const depth =
      behind !== null &&
      resolveWaterEdge(
        settings,
        behind.quality,
        w,
        camera.position,
        behind.viewProjection,
        timeSeconds,
        windX,
        windZ,
        behind.reversed,
        false,
        edge,
      )
        ? behind.take()
        : null;
    if (depth === null) edge.edge[0] = 0;
    /* From under a surface that is a window, what is above as drawn so far, in the place of a mirror nothing is seen in there. */
    const above =
      depth === null &&
      behind !== null &&
      over !== false &&
      atmosphere.underwater?.window === true &&
      (camera.position[1] as number) < settings.level + (over === true ? 0 : over.height) &&
      screenOfPicture(behind.viewProjection, behind.reversed, false, edge)
        ? behind.takePicture()
        : null;
    /* And how far off each of it is, which says where the sky is, and so the sun. */
    const far = above === null || behind === null ? null : behind.take();

    /* Units one to three: the ripples, the fine waves and the depth. The mirror has the first, which is left active. */
    const { ripples } = settings;
    if (ripples !== undefined && ripples.revision > 0) this.uploadRipples(gl, ripples);
    this.bindDetail(gl);
    if (depth !== null || far !== null) {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, depth ?? far);
    }
    gl.activeTexture(gl.TEXTURE0);

    gl.enable(gl.BLEND);
    // Waves are displaced far enough that back faces show at grazing angles.
    gl.disable(gl.CULL_FACE);

    /* What the water has wetted, under it: foam up a wall shows through the film at the wall's foot. */
    if (depth !== null && behind !== null) {
      const wet = (this.wet ??= this.makeWet(gl));
      gl.useProgram(wet.program);
      this.bindSea(gl, wet.uniforms, camera, timeSeconds, settings, w, behind);
      this.bindLight(
        gl,
        wet.uniforms,
        camera,
        directionalDir,
        directionalColor,
        ambient,
        atmosphere,
        over,
        lights,
        lightFalloff,
        shading ?? this.unshaded,
      );
      gl.uniform1f(wet.uniforms['uWetReach'] ?? null, edge.reach);
      gl.uniform4fv(wet.uniforms['uWetWas'] ?? null, edge.was);
      gl.uniform1f(wet.uniforms['uWetDries'] ?? null, edge.dries);
      blendKeeping(gl, gl.ONE, gl.SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.bindVertexArray(wet.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthMask(true);
      gl.enable(gl.DEPTH_TEST);
    }

    const u = this.uniforms;
    const mirrored = reflection !== null && reflection.isReadyFor(settings.level);
    gl.useProgram(this.program);
    /* The renderer's `passGrade`: the frame's, but none in a probe's face or a capture. */
    gl.uniform1i(u['uOutputTransform'] ?? null, outputTransform);
    gl.uniform1f(u['uOutputExposure'] ?? null, outputExposure);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, camera.viewProjection);
    gl.uniformMatrix4fv(
      u['uReflectionViewProj'] ?? null,
      false,
      reflection?.viewProjection ?? camera.viewProjection,
    );
    this.bindSea(gl, u, camera, timeSeconds, settings, w, behind);
    this.bindLight(
      gl,
      u,
      camera,
      directionalDir,
      directionalColor,
      ambient,
      atmosphere,
      over,
      lights,
      lightFalloff,
      shading ?? this.unshaded,
    );
    /* A pair since 2026-08-28: a body is bounded along each of its own axes. The ocean passes one number twice. */
    gl.uniform2fv(u['uGridSpan'] ?? null, w.span);
    const look = waterAppearance(settings);
    gl.uniform1f(u['uNadirOpacity'] ?? null, look.nadirOpacity);
    gl.uniform1f(u['uVisibility'] ?? null, look.visibility);
    gl.uniform1f(u['uMirror'] ?? null, look.mirror);
    gl.uniform3fv(u['uDeepColor'] ?? null, settings.deepColor);
    gl.uniform3fv(u['uShallowColor'] ?? null, settings.shallowColor);
    gl.bindTexture(gl.TEXTURE_2D, above ?? (mirrored ? reflection.texture : null));
    gl.uniform1i(u['uReflectionMap'] ?? null, 0);
    gl.uniform1i(
      u['uReflectionEnabled'] ?? null,
      above !== null && far !== null ? 2 : mirrored ? 1 : 0,
    );
    if (above !== null && behind !== null) {
      gl.uniformMatrix4fv(u['uDepthToWorld'] ?? null, false, edge.depthToWorld);
      gl.uniformMatrix4fv(u['uWorldToDepth'] ?? null, false, edge.worldToDepth);
      gl.uniform2f(u['uInvViewport'] ?? null, 1 / behind.width, 1 / behind.height);
    }
    gl.uniform2f(
      u['uReflectionTexelSize'] ?? null,
      mirrored ? 1 / reflection.textureWidth : 1,
      mirrored ? 1 / reflection.textureHeight : 1,
    );
    gl.uniform1i(u['uReflectionFilterTaps'] ?? null, this.reflectionFilterTaps);

    blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(w.bounded ? this.patchVao : this.vao);
    gl.drawElements(
      gl.TRIANGLES,
      w.bounded ? this.patchIndexCount : this.indexCount,
      gl.UNSIGNED_INT,
      0,
    );
    gl.bindVertexArray(null);
    gl.depthMask(true);

    gl.enable(gl.CULL_FACE);
    endBlend(gl);
    gl.bindTexture(gl.TEXTURE_2D, null);
    if (depth !== null || far !== null) {
      /* Off its unit, or a later pass attaches this copy to draw into while a program still names it: see `DecalPass`. */
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    }
  }

  /** The sea itself, which the surface and what it wets both read: one list, and a program takes what it names. */
  private bindSea(
    gl: WebGL2RenderingContext,
    u: Record<string, WebGLUniformLocation>,
    camera: FrameView,
    timeSeconds: number,
    settings: WaterBody,
    w: ResolvedWater,
    behind: WaterBehind | null,
  ): void {
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform1f(u['uTime'] ?? null, timeSeconds);
    gl.uniform4fv(u['uLiquid'] ?? null, this.liquid.look);
    gl.uniform3fv(u['uLiquidFoam'] ?? null, this.liquid.foam);
    gl.uniform3fv(u['uLiquidGlow'] ?? null, this.liquid.glow);
    gl.uniform4fv(u['uLiquidStain'] ?? null, this.liquid.stain);
    gl.uniform1f(u['uWaterLevel'] ?? null, settings.level);
    gl.uniform2fv(u['uGridOrigin'] ?? null, w.origin);
    gl.uniform2fv(u['uGridHalf'] ?? null, w.half);
    gl.uniform2fv(u['uNearHalf'] ?? null, w.nearHalf);
    gl.uniform2fv(u['uGridForward'] ?? null, w.forward);
    gl.uniform2fv(u['uWindDir'] ?? null, w.windDir);
    gl.uniform1f(u['uWaveGain'] ?? null, w.waveGain);
    gl.uniform1f(u['uFoamGain'] ?? null, w.foamGain);
    const dry = settings.dry;
    gl.uniform1i(u['uDryCount'] ?? null, dry?.count ?? 0);
    if (dry !== undefined && dry.count > 0) {
      gl.uniform4fv(u['uDryPlace'] ?? null, dry.places);
      gl.uniform4fv(u['uDrySize'] ?? null, dry.sizes);
    }
    /* The sea's fine waves, turned to the wind, and their clock: the sea is rough in the wind whether or not it has ripples. */
    gl.uniform1i(u['uDetail'] ?? null, 2);
    gl.uniform4f(
      u['uDetailWind'] ?? null,
      w.windDir[0] ?? 1,
      w.windDir[1] ?? 0,
      OCEAN_DETAIL_TILE,
      this.liquid.chop,
    );
    gl.uniform1f(u['uRippleClock'] ?? null, timeSeconds % 1000);
    const { ripples } = settings;
    const stirred = ripples !== undefined && ripples.revision > 0;
    gl.uniform1i(u['uRipples'] ?? null, 1);
    gl.uniform4f(
      u['uRippleArea'] ?? null,
      stirred ? ripples.originX : 0,
      stirred ? ripples.originZ : 0,
      stirred ? ripples.size : 1,
      stirred ? RIPPLE_STEEPEST : 0,
    );
    const { edge } = this;
    gl.uniform4fv(u['uEdge'] ?? null, edge.edge);
    gl.uniform1i(u['uSceneDepth'] ?? null, 3);
    if (behind === null || (edge.edge[0] as number) === 0) return;
    gl.uniformMatrix4fv(u['uDepthToWorld'] ?? null, false, edge.depthToWorld);
    gl.uniformMatrix4fv(u['uWorldToDepth'] ?? null, false, edge.worldToDepth);
    gl.uniform2f(u['uInvViewport'] ?? null, 1 / behind.width, 1 / behind.height);
  }

  /** What lights it and what lies between it and the eye. Water is lit by lamps as well as by its sky: indoors they are all of it. */
  private bindLight(
    gl: WebGL2RenderingContext,
    u: Record<string, WebGLUniformLocation>,
    camera: FrameView,
    directionalDir: Vec3,
    directionalColor: Vec3,
    ambient: Vec3,
    atmosphere: Atmosphere,
    over: boolean | OverEye,
    lights: PointLightSet | null,
    lightFalloff: 'smooth' | 'inverseSquare',
    shading: WaterShading,
  ): void {
    gl.uniform3fv(u['uDirectionalDir'] ?? null, directionalDir);
    gl.uniform3fv(u['uDirectionalColor'] ?? null, directionalColor);
    gl.uniform3fv(u['uAmbient'] ?? null, ambient);
    bindPointLights(gl, u, lights, lightFalloff);
    bindSunShade(gl, u, shading.sun, WATER_SUN_UNIT, shading.sunMap);
    gl.uniform4fv(u['uRainOn'] ?? u['uRainOn[0]'] ?? null, shading.weather ?? NO_WEATHER);
    bindWaterShade(gl, u, shading.lamps, WATER_LAMPS_UNIT, shading.lampMaps);
    bindAtmosphere(gl, u, atmosphere, camera.position[1] ?? 0, over);
  }

  /** For whoever draws water without a renderer's shadows: every light whole. */
  private readonly liquid = createResolvedLiquid();
  private readonly unshaded: WaterShading = {
    weather: null,
    sun: createSunShade(),
    lamps: createWaterShade(),
    sunMap: null,
    lampMaps: null,
  };

  /** The pass over what the water has wetted, made for the first body with an edge and for no water without one. */
  private makeWet(gl: WebGL2RenderingContext): WetPass {
    const program = compileProgram(gl, FULLSCREEN_VERT, WATER_WET_FRAG, 'waterWet');
    const vao = gl.createVertexArray();
    if (vao === null) throw new Error('WaterRenderer: createVertexArray failed');
    return {
      program,
      uniforms: uniformLocations(gl, program, 'waterWet', undefined, SHARED_WRITES),
      vao,
    };
  }

  /** The ripples' texels and their mips into their texture on unit 1, which is left bound there for the draw. */
  private uploadRipples(gl: WebGL2RenderingContext, field: RippleField): void {
    gl.activeTexture(gl.TEXTURE1);
    if (this.ripples === null || this.ripples.cells !== field.cells) {
      if (this.ripples !== null) gl.deleteTexture(this.ripples.texture);
      const texture = gl.createTexture();
      if (texture === null) throw new Error('waterRenderer: could not make the ripples texture');
      gl.bindTexture(gl.TEXTURE_2D, texture);
      field.levels.forEach((level, mip) => {
        const side = Math.max(1, field.cells >> mip);
        gl.texImage2D(
          gl.TEXTURE_2D,
          mip,
          gl.RGBA8,
          side,
          side,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          level,
        );
      });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.ripples = { texture, cells: field.cells, revision: field.revision };
      return;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.ripples.texture);
    if (this.ripples.revision === field.revision) return;
    this.ripples.revision = field.revision;
    field.levels.forEach((level, mip) => {
      const side = Math.max(1, field.cells >> mip);
      gl.texSubImage2D(gl.TEXTURE_2D, mip, 0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, level);
    });
  }

  /**
   * The sea's fine waves on unit 2, made the first time and kept: their whole mip chain, filtered anisotropically where the
   * device can, so a grazing sea stays a texture and does not alias.
   */
  private bindDetail(gl: WebGL2RenderingContext): void {
    gl.activeTexture(gl.TEXTURE2);
    if (this.detail === null) {
      const made = makeOceanDetail();
      const texture = gl.createTexture();
      if (texture === null) throw new Error('waterRenderer: could not make the fine waves texture');
      gl.bindTexture(gl.TEXTURE_2D, texture);
      made.levels.forEach((level, mip) => {
        const side = Math.max(1, made.size >> mip);
        gl.texImage2D(
          gl.TEXTURE_2D,
          mip,
          gl.RGBA8,
          side,
          side,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          level,
        );
      });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic');
      if (anisotropic !== null)
        gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      this.detail = texture;
    } else gl.bindTexture(gl.TEXTURE_2D, this.detail);
  }

  /** Build the near sheet again at another resolution, into the same two buffers. Not per frame: on a change only. */
  regrid(gl: WebGL2RenderingContext, resolution: number): void {
    const grid = buildWaterGrid(resolution, this.nearExtent, this.farExtent);
    const offsets = this.buffers[0];
    const indices = this.buffers[1];
    if (offsets === undefined || indices === undefined) return;
    this.resolution = resolution;
    this.cellSize = grid.cellSize;
    this.nearHalfExtent = grid.nearHalfExtent;
    this.farHalfExtent = grid.farHalfExtent;
    this.indexCount = grid.indices.length;
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, offsets);
    gl.bufferData(gl.ARRAY_BUFFER, grid.offsets, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    /* The element binding belongs to the vertex array, so it is bound through it. */
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, grid.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  dispose(gl: WebGL2RenderingContext): void {
    for (const buffer of this.buffers) gl.deleteBuffer(buffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteVertexArray(this.patchVao);
    gl.deleteProgram(this.program);
    if (this.wet !== null) {
      gl.deleteProgram(this.wet.program);
      gl.deleteVertexArray(this.wet.vao);
      this.wet = null;
    }
    if (this.ripples !== null) gl.deleteTexture(this.ripples.texture);
    this.ripples = null;
    if (this.detail !== null) gl.deleteTexture(this.detail);
    this.detail = null;
  }
}
