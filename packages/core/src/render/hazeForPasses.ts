/**
 * The haze for a pass that writes its own shader: what lies between the eye and what it draws, as every pass of the engine has it.
 *
 * A pass that came through `registerPass` draws beside meshes that go pale with distance, and one that knows nothing of that stands in front of them all: hair on somebody who is all but gone in the mist, at full contrast. The
 * engine's own passes read `shaders/fog.ts` in GLSL; this is the same in WGSL, with its numbers in a block that goes wherever a pass keeps its own.
 *
 * `writeHaze` puts them there and `HAZE_WGSL` reads them, out of a `var<private>` or a member called `haze`. What it gives up is WebGL2, where a pass pastes the GLSL. What would make it wrong is a term that is added to one
 * of the two and not the other: `hazeForPasses.test.ts` translates the one and compares, so that cannot pass unseen.
 */
import { createResolvedAtmosphere, resolveAtmosphere } from './atmosphere.ts';
import type { Atmosphere } from './atmosphere.ts';
import type { OverEye } from './waveOverEye.ts';

/** How many floats of a uniform block it takes: nine rows of four. */
export const HAZE_FLOATS = 36;

/** One for all, since it is filled and read within one call. */
const NOW = createResolvedAtmosphere();

/**
 * The haze of a frame into `out` at `at`, for an eye at the height `eyeY`. `water` as the renderer is told: whether there is water the eye may be in, and how high its waves are over the eye. Allocates nothing.
 */
export function writeHaze(
  env: Atmosphere & { readonly directionalDir?: ArrayLike<number> },
  eyeY: number,
  out: Float32Array,
  at = 0,
  water: boolean | OverEye = true,
): void {
  const m = resolveAtmosphere(env, eyeY, water, NOW);
  out.set(m.fogColor, at);
  out[at + 3] = 0;
  out[at + 4] = m.fogDensity;
  out[at + 5] = m.fogHeightFalloff;
  out[at + 6] = m.fogEyeY;
  out[at + 7] = m.underwaterFogDensity;
  out[at + 8] = m.fogNear;
  out[at + 9] = m.fogFar;
  out[at + 10] = m.fogMode;
  out[at + 11] = m.underwaterSurfaceY;
  out.set(m.underwaterColor, at + 12);
  out[at + 15] = 0;
  out.set(m.underwater, at + 16);
  out.set(m.underwaterRise, at + 20);
  out.set(m.fogLayer2, at + 24);
  out.set(m.fogGlow, at + 28);
  out.set(m.fogGlowDir, at + 32);
}

/** The block, for a struct or a uniform of a pass's own. */
export const HAZE_STRUCT_WGSL = /* wgsl */ `
struct Haze {
  color: vec4f,
  medium: vec4f,
  range: vec4f,
  waterColor: vec4f,
  water: vec4f,
  rise: vec4f,
  layer2: vec4f,
  glow: vec4f,
  glowDir: vec4f,
}
`;

/**
 * Reads a `haze: Haze` that is in scope. What a pass calls is the last of them: `throughMedium(lit, dist, pointY, toPoint)`, what is seen of `lit` at a point `dist` metres off at the height `pointY`, in the direction `toPoint` from
 * the eye. In linear light, before the frame is graded.
 */
export const HAZE_WGSL = /* wgsl */ `
fn inWater(up: f32) -> f32 {
  if (haze.rise.w <= 0.0) { return haze.water.x; }
  return clamp(haze.water.x - haze.rise.w * up, 0.0, 1.0);
}
fn mediumColorAt(up: f32) -> vec3f {
  var water = haze.waterColor.rgb;
  if (haze.rise.w >= 0.0) { water = water * exp(haze.rise.xyz * up); }
  return mix(haze.color.rgb, water, inWater(up));
}
fn mediumColor() -> vec3f {
  return mediumColorAt(0.0);
}
fn upTo(dist: f32, pointY: f32) -> f32 {
  return clamp((pointY - haze.medium.z) / max(dist, 1e-3), -1.0, 1.0);
}
fn wetWay(dist: f32, pointY: f32) -> f32 {
  if (haze.rise.w < 0.0 || pointY <= haze.range.w) { return dist; }
  return dist * clamp((haze.range.w - haze.medium.z) / max(pointY - haze.medium.z, 1e-3), 0.0, 1.0);
}
fn waterFog(dist: f32, pointY: f32) -> f32 {
  let wet = haze.medium.w * wetWay(dist, pointY);
  if (haze.medium.w < 0.0) { return 1.0 - exp(wet); }
  return 1.0 - exp2(-wet * wet * 1.442695);
}
fn waterTakes(dist: f32, pointY: f32) -> vec3f {
  if (haze.rise.w < 0.0) { return vec3f(1.0); }
  return mix(vec3f(1.0), exp(-haze.water.yzw * wetWay(dist, pointY)), inWater(upTo(dist, pointY)));
}
fn hazeDepth(dist: f32, pointY: f32) -> f32 {
  let start = min(haze.range.x, dist);
  let before = select(0.0, start / dist, dist > 0.0);
  let t = (pointY - haze.medium.z) * haze.medium.y;
  let rest = t * (1.0 - before);
  let denom = select(rest, 1e-4, abs(rest) < 1e-4);
  var depth = haze.medium.x * exp(-t * before) * (dist - start) * (1.0 - exp(-denom)) / denom;
  if (haze.layer2.x > 0.0) {
    let t2 = (pointY - haze.medium.z) * haze.layer2.y;
    let rest2 = t2 * (1.0 - before);
    let denom2 = select(rest2, 1e-4, abs(rest2) < 1e-4);
    depth += haze.layer2.x * exp(-t2 * before) * (dist - start) * (1.0 - exp(-denom2)) / denom2;
  }
  return depth;
}
fn mediumFog(dist: f32, pointY: f32) -> f32 {
  let under = inWater(upTo(dist, pointY));
  let cut = haze.layer2.w > 0.0 && dist > haze.layer2.w;
  if (haze.range.z == 1.0) {
    let span = max(haze.range.y - haze.range.x, 1e-4);
    let ramp = select(min(clamp((dist - haze.range.x) / span, 0.0, 1.0), 1.0 - haze.layer2.z), 0.0, cut);
    if (under <= 0.0) { return ramp; }
    return mix(ramp, waterFog(dist, pointY), under);
  }
  let air = select(1.0 - max(exp(-hazeDepth(dist, pointY)), haze.layer2.z), 0.0, cut);
  if (under <= 0.0) { return air; }
  return mix(air, waterFog(dist, pointY), under);
}
fn mediumGlow(dist: f32, pointY: f32, toPoint: vec3f) -> vec3f {
  if (max(max(haze.glow.r, haze.glow.g), haze.glow.b) <= 0.0) { return vec3f(0.0); }
  if (haze.glowDir.w < 0.0) {
    let about = pow(clamp(dot(toPoint, haze.glowDir.xyz), 0.0, 1.0), haze.glow.a);
    return haze.glow.rgb * (about * waterFog(dist, pointY) * inWater(toPoint.y));
  }
  if (haze.range.z == 1.0) { return vec3f(0.0); }
  if (haze.layer2.w > 0.0 && dist > haze.layer2.w) { return vec3f(0.0); }
  let span = dist - min(haze.range.x, dist);
  if (span <= 0.0) { return vec3f(0.0); }
  let perMetre = hazeDepth(dist, pointY) / span;
  let hidden = 1.0 - exp(-perMetre * max(span - haze.glowDir.w, 0.0));
  let lobe = pow(clamp(dot(toPoint, haze.glowDir.xyz), 0.0, 1.0), haze.glow.a);
  return haze.glow.rgb * (lobe * hidden * (1.0 - inWater(toPoint.y)));
}
fn waterTint(dist: f32, pointY: f32) -> vec3f {
  if (haze.rise.w >= 0.0 && max(max(haze.water.y, haze.water.z), haze.water.w) > 0.0) {
    return waterTakes(dist, pointY);
  }
  return mix(vec3f(1.0), vec3f(0.42) + haze.waterColor.rgb * 2.0, inWater(upTo(dist, pointY)) * 0.55);
}
fn throughMedium(lit: vec3f, dist: f32, pointY: f32, toPoint: vec3f) -> vec3f {
  return mix(lit * waterTakes(dist, pointY), mediumColorAt(toPoint.y), mediumFog(dist, pointY)) +
    mediumGlow(dist, pointY, toPoint);
}
`;
