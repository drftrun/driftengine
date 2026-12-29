import { LIVE_POINT_SHADOW_MAPS, MAX_POINT_LIGHTS } from './lightBudget.ts';
import type { ResolvedPointShadows } from './pointShadowImage.ts';
import type { SunShade } from './sunShade.ts';

/**
 * What stands before each lamp, packed for `shaders/waterLamps.ts`: the maps the lit stage resolved this frame, a lamp's
 * still one in two vectors of its own and the live ones, of which there are never more than two, once each.
 *
 * **The live ones are not a lamp's own two vectors as in the air** (`resolveMediumLamps`): the water has a hull's worth of
 * other uniforms beside them, and a phone promises a fragment stage 224 vectors. Which live map is a lamp's is a number in
 * the still one's `w`, counted from 1.
 */
export interface WaterShade {
  /** Layer, near plane, presence (0 for no map), and which live map: `uLampShade`. */
  readonly still: Float32Array;
  /** Where the still map was drawn from, and its far plane: `uLampShadeAt`. */
  readonly stillAt: Float32Array;
  readonly live: Float32Array;
  readonly liveAt: Float32Array;
}

/** A target for `resolveWaterShade`, made once outside the frame loop: nothing before any lamp. */
export function createWaterShade(): WaterShade {
  return {
    still: new Float32Array(MAX_POINT_LIGHTS * 4),
    stillAt: new Float32Array(MAX_POINT_LIGHTS * 4),
    live: new Float32Array(LIVE_POINT_SHADOW_MAPS * 4),
    liveAt: new Float32Array(LIVE_POINT_SHADOW_MAPS * 4),
  };
}

/** The first `count` lamps' maps into `out`. `shadows` is null where the profile has none. Allocates nothing. */
export function resolveWaterShade(
  count: number,
  shadows: ResolvedPointShadows | null,
  out: WaterShade,
): WaterShade {
  let live = 0;
  for (let i = 0; i < count; i++) {
    const at = i * 4;
    const layer = shadows === null ? -1 : (shadows.layers[i] as number);
    out.still[at] = Math.max(0, layer);
    out.still[at + 1] = shadows?.near[i] ?? 0;
    out.still[at + 2] = layer < 0 ? 0 : (shadows?.presence[i] ?? 0);
    out.still[at + 3] = 0;
    if (shadows === null) continue;
    for (let k = 0; k < 4; k++) out.stillAt[at + k] = shadows.projections[at + k] as number;
    const liveLayer = shadows.liveLayers[i] as number;
    if (liveLayer < 0 || live >= LIVE_POINT_SHADOW_MAPS) continue;
    const to = live * 4;
    out.live[to] = liveLayer;
    out.live[to + 1] = shadows.liveNear[i] as number;
    out.live[to + 2] = shadows.liveWeights[i] as number;
    for (let k = 0; k < 4; k++) out.liveAt[to + k] = shadows.liveProjections[at + k] as number;
    live += 1;
    out.still[at + 3] = live;
  }
  return out;
}

/** All that shades a body of water on WebGL2: what is chosen, and the two maps it is read from. */
export interface WaterShading {
  /** The weather on it: `resolveWeather`'s rows, or null for none. */
  weather: Float32Array | null;
  readonly sun: SunShade;
  readonly lamps: WaterShade;
  sunMap: WebGLTexture | null;
  lampMaps: WebGLTexture | null;
}

/** Bind it on WebGL2, the lamps' maps on `unit`: `texture` is a stand-in where there are none. */
export function bindWaterShade(
  gl: WebGL2RenderingContext,
  u: Readonly<Record<string, WebGLUniformLocation>>,
  shade: WaterShade,
  unit: number,
  texture: WebGLTexture | null,
): void {
  gl.uniform4fv(u['uLampShade'] ?? null, shade.still);
  gl.uniform4fv(u['uLampShadeAt'] ?? null, shade.stillAt);
  gl.uniform4fv(u['uLiveShade'] ?? null, shade.live);
  gl.uniform4fv(u['uLiveShadeAt'] ?? null, shade.liveAt);
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(u['uPointShadows'] ?? null, unit);
}
