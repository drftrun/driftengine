import type { Environment } from './environment.ts';
import { orthographicDepthSpan } from './lightMatrix.ts';
import { DIRECTIONAL_SHADOW_FADE_START, POINT_SHADOW_FADE_START } from './renderQuality.ts';

/**
 * What `shaders/sunShade.ts` is told, chosen once and bound twice: how strong the sun's shadow is this frame, which layers
 * hold anything, and how far a shadow reaches. The numbers are here so that both backends shade the same water.
 */
export interface SunShade {
  /** Strength, texels across, and the still and the moving map's depth in metres: `uSunShade`. A strength of 0 asks nothing. */
  readonly numbers: Float32Array;
  /** Metres behind a caster, along the light, over which its shadow dissolves: `uSunShadeReach`. */
  readonly reach: Float32Array;
  layers: number;
  matrix: ArrayLike<number>;
  moving: ArrayLike<number>;
}

/** What it is chosen from. */
export interface SunShadeScene {
  readonly env: Pick<
    Environment,
    'directionalDir' | 'directionalColor' | 'shadowStrength' | 'shadowDepthSpan' | 'lightViewProj'
  >;
  /** The matrix the moving layer was drawn with, which is the still one's where a caller never fitted it apart. */
  moving: ArrayLike<number>;
  /** `SunLayersFilled.read`. */
  layers: number;
  /** Texels across the sun's map, or 0 where the profile has none. */
  mapSize: number;
  /** `directionalShadowMaxDistance`, metres along the ground, and `directionalShadowMaxSlope`. */
  maxDistance: number;
  maxSlope: number;
}

const IDENTITY: ArrayLike<number> = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** A shadow that goes along the ground no way at all, under a sun straight overhead, still ends somewhere. */
const FARTHEST = 1e6;

/** A target for `resolveSunShade`, made once outside the frame loop: nothing shaded until it is filled. */
export function createSunShade(): SunShade {
  return {
    numbers: new Float32Array([0, 1, 1, 1]),
    reach: new Float32Array([FARTHEST, FARTHEST * 2]),
    layers: 0,
    matrix: IDENTITY,
    moving: IDENTITY,
  };
}

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / Math.max(to - from, 1e-9)));
  return t * t * (3 - 2 * t);
}

/** The frame's sun shadow into `out`, by the lit stage's own rules. Allocates nothing. */
export function resolveSunShade(scene: SunShadeScene, out: SunShade): SunShade {
  const { env } = scene;
  const [r, g, b] = env.directionalColor;
  const [x, y, z] = env.directionalDir;
  const along = Math.hypot(x as number, z as number);
  const slope = along / Math.max(y as number, 0.001);
  const matrix = env.lightViewProj as ArrayLike<number> | undefined;
  /* No map, no sun, or no pass drawn for it this frame: a stale map would lay last frame's shadows on this one's water. */
  const asked =
    scene.mapSize > 0 && matrix !== undefined && (r as number) + (g as number) + (b as number) > 0;
  const { numbers, reach } = out;
  numbers[0] = asked
    ? Math.min(1, Math.max(0, env.shadowStrength ?? 0)) *
      (1 - smoothstep(scene.maxSlope * DIRECTIONAL_SHADOW_FADE_START, scene.maxSlope, slope))
    : 0;
  if ((numbers[0] as number) <= 0) {
    numbers[0] = 0;
    return out;
  }
  numbers[1] = scene.mapSize;
  numbers[2] = env.shadowDepthSpan;
  numbers[3] = orthographicDepthSpan(scene.moving);
  const far = Math.min(FARTHEST, scene.maxDistance / Math.max(along, 1e-6));
  reach[0] = far * POINT_SHADOW_FADE_START;
  reach[1] = far;
  out.layers = scene.layers;
  out.matrix = matrix as ArrayLike<number>;
  out.moving = scene.moving;
  return out;
}

/** Bind it on WebGL2, the map on `unit`: `texture` is a stand-in where there is no map, since a sampler has to have one. */
export function bindSunShade(
  gl: WebGL2RenderingContext,
  u: Readonly<Record<string, WebGLUniformLocation>>,
  shade: SunShade,
  unit: number,
  texture: WebGLTexture | null,
): void {
  gl.uniform4fv(u['uSunShade'] ?? null, shade.numbers);
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(u['uSunShadows'] ?? null, unit);
  if ((shade.numbers[0] as number) <= 0) return;
  gl.uniform2fv(u['uSunShadeReach'] ?? null, shade.reach);
  gl.uniform1i(u['uSunShadeLayers'] ?? null, shade.layers);
  gl.uniformMatrix4fv(u['uSunShadeMatrix'] ?? null, false, shade.matrix as Float32Array);
  gl.uniformMatrix4fv(u['uSunShadeMoving'] ?? null, false, shade.moving as Float32Array);
}
