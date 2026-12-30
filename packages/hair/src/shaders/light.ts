/**
 * How much light comes to each part of the hair: along the way to the sun and to the three strongest lamps, and along six ways about it, which
 * is what every other lamp and the light from all round go by. Worked out where the hair or the light has moved, and kept.
 *
 * **For each cell of the volume that has hair in it, and not for each place on each hair.** How thick the hair lies is known no finer than a
 * cell, so what comes through it is not either; and there are some tens of thousands of cells with hair in them where there are a million
 * places. Asked at every place, it was four of the five milliseconds that hair in motion took.
 */
import { CELLS, MOST_LAMPS, SHARED_WGSL, THROUGH_WGSL } from './shared.ts';

export const LIGHT_WGSL = /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<uniform> lamps: array<Lamp, ${MOST_LAMPS}>;
@group(0) @binding(2) var thick: texture_3d<f32>;
@group(0) @binding(3) var across: sampler;
@group(0) @binding(4) var near: texture_storage_3d<rgba8unorm, write>;
@group(0) @binding(5) var plus: texture_storage_3d<rgba8unorm, write>;
@group(0) @binding(6) var less: texture_storage_3d<rgba8unorm, write>;
${THROUGH_WGSL}
/* How far light spreads behind a head for each metre, whatever it comes from: it goes from hair to hair round the edge. */
const ROUND_IT = 0.12;
/* And light that comes from a sixth of all there is. */
const ALL_ROUND = 0.5;
fn comes(p: vec3f, toward: vec3f, far: f32, wide: f32) -> f32 {
  return comesThrough(p, toward, far) * pastSolids(p, toward, far, ROUND_IT + wide);
}

@compute @workgroup_size(4, 4, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  /* Nobody asks about air: what is read here is read where there is hair, or in a cell beside it, and beside it is over the corner as well. Asked of the six
     that share a side, the ones over a corner were taken for air and said to be in full light, and a hair near them read a share of that in the deepest shade.
     Eight reads half way to the eight corners are all twenty-seven. */
  var hair = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let corner = vec3f(f32(k & 1u), f32((k >> 1u) & 1u), f32(k >> 2u));
    hair += textureSampleLevel(thick, across, (vec3f(id) + corner) / ${CELLS}.0, 0.0).r;
  }
  if (hair <= 0.0) {
    textureStore(near, id, vec4f(1.0));
    textureStore(plus, id, vec4f(1.0));
    textureStore(less, id, vec4f(1.0));
    return;
  }
  let p = frame.low.xyz + (vec3f(id) + 0.5) * frame.low.w;
  let scale = length(frame.model[0].xyz);
  let turn = transpose(mat3x3f(frame.model[0].xyz, frame.model[1].xyz, frame.model[2].xyz)) * (1.0 / scale);
  var strongest = vec4f(1.0);
  strongest.x = comes(p, turn * frame.sun.xyz, 9.0, 0.01);
  for (var k = 0u; k < min(3u, u32(frame.sun.w)); k++) {
    let to = turn * (lamps[k].at.xyz - frame.model[3].xyz) / scale - p;
    let far = length(to);
    strongest[k + 1u] = comes(p, to / max(far, 1e-5), far, lamps[k].color.w / scale / max(far, 0.1));
  }
  textureStore(near, id, strongest);
  textureStore(plus, id, vec4f(comes(p, vec3f(1.0, 0.0, 0.0), 9.0, ALL_ROUND), comes(p, vec3f(0.0, 1.0, 0.0), 9.0, ALL_ROUND), comes(p, vec3f(0.0, 0.0, 1.0), 9.0, ALL_ROUND), 1.0));
  textureStore(less, id, vec4f(comes(p, vec3f(-1.0, 0.0, 0.0), 9.0, ALL_ROUND), comes(p, vec3f(0.0, -1.0, 0.0), 9.0, ALL_ROUND), comes(p, vec3f(0.0, 0.0, -1.0), 9.0, ALL_ROUND), 1.0));
}
`;
