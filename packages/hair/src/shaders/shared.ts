/** What every step of drawing hair reads: the frame, its lamps, and how light passes through hair. WGSL, written by hand: compute has no other backend. */
import { HAZE_FLOATS, HAZE_STRUCT_WGSL } from '@driftengine/core';
import { SEED_FLOATS } from '../grow.ts';

export const MOST_LAMPS = 16;
export const MOST_SOLIDS = 4;
/** Cells of the volume that says how thick the hair lies, each way. */
export const CELLS = 64;

/** Where each part of the frame's block is, in floats. `writeFrame` in `frame.ts` fills it. */
export const FRAME = {
  clip: 0,
  model: 16,
  /** The eye in the world, and how large a pixel is a metre away. */
  eye: 32,
  /** Toward the sun, and how many lamps there are. */
  sun: 36,
  /** Its colour, and how much of it a shadow takes. */
  sunColor: 40,
  ambient: 44,
  ground: 48,
  /** The hair's colour, and how thick a hair is drawn now. */
  color: 52,
  /** Roughness, tilt, scatter, how much comes through from behind. */
  lobes: 56,
  /** Where the volume begins in the head's space, and how large a cell is. */
  low: 60,
  /** How many hairs are drawn, places along each, places along a lock, solids. */
  counts: 64,
  /** How much light a hair takes from what passes it, how much lighter the tips are, the chance added this frame, how thick a hair is. */
  dims: 68,
  /** The falloff of lamps, the shadow map's side, its layers, one over its depth in metres. */
  lamps: 72,
  /** From the world to the sun's map, for what stands still and for what moves. */
  sunMap: 76,
  sunMoving: 92,
  /** Two rows each: an end and how far about it, and the other end. In the head's space. */
  solids: 108,
  /** Where the picture of `veil.ts` is in the frame's own, its middle and half its size. */
  veil: 108 + 32,
  /** How large a place of that picture is at the head, in metres, and how far the head is. */
  more: 108 + 36,
  /** What lies between the eye and it: `writeHaze` of the engine. */
  haze: 108 + 40,
} as const;
export const FRAME_FLOATS = FRAME.haze + HAZE_FLOATS;
export const LAMP_FLOATS = 16;

export const SHARED_WGSL = /* wgsl */ `${HAZE_STRUCT_WGSL}
struct Frame {
  clip: mat4x4f,
  model: mat4x4f,
  eye: vec4f,
  sun: vec4f,
  sunColor: vec4f,
  ambient: vec4f,
  ground: vec4f,
  color: vec4f,
  lobes: vec4f,
  low: vec4f,
  counts: vec4f,
  dims: vec4f,
  lamps: vec4f,
  sunMap: mat4x4f,
  sunMoving: mat4x4f,
  solids: array<vec4f, ${MOST_SOLIDS * 2}>,
  veil: vec4f,
  more: vec4f,
  haze: Haze,
}
struct Lamp {
  /* Where it is and how far it reaches; its colour and how large it is; where it points and the cosine it ends at; the cosine it is whole to, a falloff of its own. */
  at: vec4f,
  color: vec4f,
  aim: vec4f,
  more: vec4f,
}
/* A hair, as grow.ts deals it. */
struct Seed {
  place: vec4f,
  wave: vec4f,
  goes: vec4f,
  /* Its tone, how thick it is of what they are, a number of chance, and the sample it begins at. */
  own: vec4f,
}
`;
if (SEED_FLOATS !== 16) throw new Error('hair: a seed is four rows, and the shader reads four');

/** What the solids leave of what sets out along a way. */
export const PAST_WGSL = /* wgsl */ `
/*
 * What the head, the neck and the shoulders leave of light that comes along \`toward\`, soft at their edges as light is: over a finger's width where the hair
 * lies on them, and over \`soft\` more for each metre it hangs behind. Over the one width everywhere, a lamp behind a head drew a line across its crown.
 */
fn pastSolids(p: vec3f, toward: vec3f, far: f32, soft: f32) -> f32 {
  var left = 1.0;
  for (var k = 0u; k < u32(frame.counts.w); k++) {
    let a = frame.solids[k * 2u];
    let b = frame.solids[k * 2u + 1u].xyz;
    /* The nearest the ray and the solid's own line come to each other. */
    let u = b - a.xyz;
    let w = p - a.xyz;
    let uu = dot(u, u);
    let ud = dot(u, toward);
    let uw = dot(u, w);
    let dw = dot(toward, w);
    let across = max(uu - ud * ud, 1e-9);
    var s = clamp((uw - ud * dw) / across, 0.0, 1.0);
    if (uu < 1e-9) { s = 0.0; }
    let t = dot(a.xyz + u * s - p, toward);
    if (t <= 0.0 || t >= far) { continue; }
    let miss = length(p + toward * t - a.xyz - u * s);
    /* What lies on it is not in it: from a hair's own place outward it is clear. */
    let half = 0.1 + soft * t / a.w;
    left *= smoothstep(0.94 - half, 0.94 + half, miss / a.w);
  }
  return left;
}
`;

/** And how much hair is on that way, and what of the light arrives. Wants `thick` and `across` bound. */
export const THROUGH_WGSL = /* wgsl */ `${PAST_WGSL}
fn comesThrough(p: vec3f, toward: vec3f, far: f32) -> f32 {
  let size = frame.low.w * ${CELLS}.0;
  var hair = 0.0;
  var t = frame.low.w * 0.6;
  var step = frame.low.w * 0.8;
  for (var i = 0; i < 10; i++) {
    if (t > far) { break; }
    let at = (p + toward * t - frame.low.xyz) / size;
    if (any(at < vec3f(0.0)) || any(at > vec3f(1.0))) { break; }
    hair += textureSampleLevel(thick, across, at, 0.0).r * step;
    t += step;
    step *= 1.25;
  }
  /* Thousands of metres of hair in a cubic metre, times how thick one is: how many a metre of light meets. */
  return exp(-hair * 1e3 * frame.dims.w * frame.dims.x);
}
`;
