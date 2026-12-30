/**
 * What each place on each hair sends to the eye, in every frame.
 *
 * **At places along a hair and not at every pixel**: sixty thousand hairs close by cover eighty million pixels, most of them behind other
 * hair, and light worked out at each was ten of a frame's twelve milliseconds. Along a hair it changes slowly. What it gives up is a
 * highlight narrower than the way from one place to the next, which the lobes of hair are not.
 *
 * **What nobody sees is not shaded and not drawn**: what has enough hair before it (`veil.ts`), what the head itself is before, and what is off the
 * picture is left out here, and has no width where it is drawn.
 *
 * The lobes are the lit shader's (`render/shaders/flat/hair.ts` of the engine), written again in WGSL and held to it by
 * `shade.test.ts`: hair is the same hair as cards and as this.
 */
import { HAZE_WGSL } from '@driftengine/core';
import { CELLS, MOST_LAMPS, PAST_WGSL, SHARED_WGSL } from './shared.ts';
import { VEILED_WGSL } from './veil.ts';

export const LOBES_WGSL = /* wgsl */ `
const HAIR_F0 = 0.046520569;
const HAIR_MIN_BETA = 0.05;
const HAIR_AREA = 0.2;

fn hairLongitudinal(beta: f32, x: f32) -> f32 {
  return exp(-0.5 * x * x / (beta * beta)) / (2.5066283 * beta);
}
fn hairFresnel(cosine: f32) -> f32 {
  let c = 1.0 - clamp(cosine, 0.0, 1.0);
  return HAIR_F0 + (1.0 - HAIR_F0) * c * c * c * c * c;
}

/* What a hair along \`t\` sends toward \`v\` of light that comes from \`l\`, each lobe wider by \`grow\`. */
fn hairLobes(t: vec3f, v: vec3f, l: vec3f, albedo: vec3f, shift: f32, grow: f32, backlit: f32) -> vec3f {
  let sinI = clamp(dot(t, l), -1.0, 1.0);
  let sinO = clamp(dot(t, v), -1.0, 1.0);
  let cosD = max(cos(0.5 * abs(asin(sinO) - asin(sinI))), 1e-3);
  let lp = l - sinI * t;
  let vp = v - sinO * t;
  let cosPhi = dot(lp, vp) * inverseSqrt(dot(lp, lp) * dot(vp, vp) + 1e-4);
  let cosHalfPhi = sqrt(clamp(0.5 + 0.5 * cosPhi, 0.0, 1.0));
  let beta = max(frame.lobes.x * frame.lobes.x, HAIR_MIN_BETA);
  let x = sinI + sinO;
  let r = hairLongitudinal(beta + grow, x + 2.0 * shift) * 0.25 * cosHalfPhi
    * hairFresnel(sqrt(clamp(0.5 + 0.5 * dot(l, v), 0.0, 1.0)));
  let a = 1.0 / (1.19 / cosD + 0.36 * cosD);
  let h = cosHalfPhi * (1.0 + a * (0.6 - 0.8 * cosPhi));
  let fTT = hairFresnel(cosD * sqrt(clamp(1.0 - h * h, 0.0, 1.0)));
  let tt = hairLongitudinal(0.5 * beta + grow, x - shift) * exp(-3.65 * cosPhi - 3.98)
    * (1.0 - fTT) * (1.0 - fTT) * backlit;
  let ttPower = 0.5 * sqrt(clamp(1.0 - h * h * a * a, 0.0, 1.0)) / cosD;
  let fTRT = hairFresnel(0.5 * cosD);
  let trt = hairLongitudinal(2.0 * beta + grow, x - 3.0 * shift) * exp(17.0 * cosPhi - 16.78)
    * (1.0 - fTRT) * (1.0 - fTRT) * fTRT;
  let fibre = max(albedo, vec3f(1e-4));
  let shine = 3.14159265 * (vec3f(r) + tt * pow(fibre, vec3f(ttPower)) + trt * pow(fibre, vec3f(0.8 / cosD)));
  let wrapped = clamp((dot(hairAcross(t, v), l) + 1.0) * 0.25, 0.0, 1.0);
  return shine + sqrt(albedo) * frame.lobes.z * mix(wrapped, 1.0 - abs(sinI), 0.33);
}
/* Toward the eye across the hair. */
fn hairAcross(t: vec3f, v: vec3f) -> vec3f {
  let across_ = v - t * dot(t, v);
  let length2 = dot(across_, across_);
  return select(v, across_ * inverseSqrt(length2), length2 > 1e-8);
}
/* Light that has been through hair on its way has some of its colour. */
fn hairShade(albedo: vec3f, shadow: f32) -> vec3f {
  let hue = albedo / max(dot(albedo, vec3f(0.2126, 0.7152, 0.0722)), 1e-4);
  return shadow * pow(max(hue, vec3f(1e-4)), vec3f(1.0 - shadow));
}
`;

export const SHADE_WGSL = /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<uniform> lamps: array<Lamp, ${MOST_LAMPS}>;
@group(0) @binding(2) var<storage, read> places: array<vec4f>;
@group(0) @binding(3) var<storage, read> seeds: array<Seed>;
@group(0) @binding(4) var<storage, read_write> shaded: array<vec2u>;
@group(0) @binding(5) var across: sampler;
@group(0) @binding(6) var nearLight: texture_3d<f32>;
@group(0) @binding(7) var plusLight: texture_3d<f32>;
@group(0) @binding(8) var lessLight: texture_3d<f32>;
@group(0) @binding(9) var<storage, read> veil: array<u32>;
@group(0) @binding(10) var sunMaps: texture_depth_2d_array;
${PAST_WGSL}${LOBES_WGSL}${VEILED_WGSL}${HAZE_WGSL.replaceAll('haze.', 'frame.haze.')}
/* One layer of the sun's maps, of four texels about a place in it. */
fn sunLayer(at: vec3f, layer: i32) -> f32 {
  if (any(at < vec3f(0.0)) || any(at > vec3f(1.0))) { return 1.0; }
  /* What lies on the head is in the head's own shadow by the map and by the volume both: nothing nearer than this counts as over it. */
  let depth = at.z - 0.14 * frame.lamps.w;
  let side = frame.lamps.y;
  let cell = at.xy * side - 0.5;
  let low = floor(cell);
  let f = cell - low;
  var sum = 0.0;
  for (var k = 0; k < 4; k++) {
    let off = vec2f(f32(k & 1), f32(k >> 1u));
    let texel = clamp(low + off, vec2f(0.0), vec2f(side - 1.0));
    let w = mix(1.0 - f, f, off);
    sum += w.x * w.y * select(0.0, 1.0, depth <= textureLoad(sunMaps, vec2i(texel), layer, 0));
  }
  return sum;
}
fn sunReaches(world: vec3f) -> f32 {
  if (frame.sunColor.w <= 0.0) { return 1.0; }
  let layers = u32(frame.lamps.z);
  let still = (frame.sunMap * vec4f(world, 1.0)).xyz * 0.5 + 0.5;
  var lit_ = sunLayer(still, 0);
  if ((layers & 2u) != 0u) { lit_ *= sunLayer((frame.sunMoving * vec4f(world, 1.0)).xyz * 0.5 + 0.5, 1); }
  return mix(1.0, lit_, frame.sunColor.w);
}

fn lampAt(k: u32, world: vec3f, l: vec3f, far: f32) -> f32 {
  let lamp = lamps[k];
  let cone = smoothstep(lamp.aim.w, lamp.more.x, dot(-l, lamp.aim.xyz));
  let reach = far / max(lamp.at.w, 1e-4);
  if (lamp.more.y > 0.0) { return pow(clamp(1.0 - reach * reach, 0.0, 1.0), lamp.more.y) * cone; }
  if (frame.lamps.x > 0.5) {
    let window = clamp(1.0 - reach * reach * reach * reach, 0.0, 1.0);
    return window * window / max(far * far, 0.01) * cone;
  }
  let fall = clamp(1.0 - reach, 0.0, 1.0);
  return fall * fall * cone;
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let along = u32(frame.counts.y);
  let hair = id.x / along;
  if (hair >= u32(frame.counts.x)) { return; }
  let s = id.x % along;
  let here = places[id.x];
  let scale = length(frame.model[0].xyz);
  let turn = transpose(mat3x3f(frame.model[0].xyz, frame.model[1].xyz, frame.model[2].xyz)) * (1.0 / scale);
  /* Under other hair, or with the head itself before it. */
  let eye = turn * (frame.eye.xyz - frame.model[3].xyz) / scale;
  let away = length(eye - here.xyz);
  if (isVeiled(here.xyz) || pastSolids(here.xyz, (eye - here.xyz) / away, away, 0.0) <= 0.0) {
    shaded[id.x] = vec2u(0u, 0u);
    return;
  }
  let world = (frame.model * vec4f(here.xyz, 1.0)).xyz;
  let a = places[id.x - min(s, 1u)].xyz;
  let b = places[id.x + min(along - 1u - s, 1u)].xyz;
  let t = normalize((frame.model * vec4f(b - a, 0.0)).xyz);
  let v = normalize(frame.eye.xyz - world);
  let own = seeds[hair].own;
  let cell = (here.xyz - frame.low.xyz) / (frame.low.w * ${CELLS}.0);
  let near = textureSampleLevel(nearLight, across, cell, 0.0);
  let plus = textureSampleLevel(plusLight, across, cell, 0.0).xyz;
  let less = textureSampleLevel(lessLight, across, cell, 0.0).xyz;
  /* Lighter toward the end, by as much as it is said to have been out in the sun. */
  let grown = smoothstep(0.1, 0.8, here.w) * frame.dims.y;
  let albedo = mix(frame.color.rgb, min(vec3f(0.95), frame.color.rgb * 2.6 + 0.06), grown) * own.x;
  let shift = frame.lobes.y * (0.5 + own.w);
  let backlit = frame.lobes.w;
  var sum = hairLobes(t, v, frame.sun.xyz, albedo, shift, 0.0, backlit) * frame.sunColor.rgb
    * hairShade(albedo, near.x * sunReaches(world));
  for (var k = 0u; k < u32(frame.sun.w); k++) {
    let to = lamps[k].at.xyz - world;
    let far = max(length(to), 1e-4);
    let l = to / far;
    let falls = lampAt(k, world, l, far);
    if (falls <= 0.0) { continue; }
    var comes: f32;
    if (k < 3u) { comes = near[k + 1u]; } else {
      let d = turn * l;
      comes = dot(d * d, select(less, plus, d > vec3f(0.0)));
    }
    sum += hairLobes(t, v, l, albedo, shift, lamps[k].color.w / max(2.0 * far, 1e-3), backlit)
      * lamps[k].color.rgb * falls * hairShade(albedo, comes);
  }
  /* And light from every side, by how open it is all about it. */
  let open = dot(plus + less, vec3f(1.0 / 6.0));
  let up = hairAcross(t, v);
  let round = min(vec3f(1.0), 2.0 * hairLobes(t, v, up, albedo, shift, HAIR_AREA, 0.0));
  sum += round * mix(frame.ground.rgb, frame.ambient.rgb, up.y * 0.5 + 0.5) * hairShade(albedo, open);
  /* Seen through what is between, as the skin it grows on is. */
  let gone = length(world - frame.eye.xyz);
  sum = throughMedium(sum, gone, world.y, (world - frame.eye.xyz) / max(gone, 1e-4));
  shaded[id.x] = vec2u(pack2x16float(min(sum.rg, vec2f(6e4))), pack2x16float(vec2f(min(sum.b, 6e4), 1.0)));
}
`;
