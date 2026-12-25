/**
 * Every hair as a ribbon that faces the eye.
 *
 * **Never thinner than a pixel**, and what is missing of its width is how many of the pixel's samples it covers: as many the whole way along
 * one hair, beginning at a sample of its own. Drawn as thin as it is, a hair is a row of dashes that crawls as the head turns; and with
 * every hair on the same samples, two that lie over each other cover no more than one.
 *
 * With one sample a pixel a hair is whole or is not there, by chance; where a frame is averaged over time that chance moves with it.
 *
 * **And none of it is the frame's ambient occlusion to darken**, which is what the scene's alpha says (`sceneCoverage.ts` of the engine). That is worked
 * out from the picture's depth, where thousands of hairs a pixel wide are noise: it laid dark flecks along combed hair and
 * blotches over light hair. How deep a place is in the hair, and what of the head is before it, is known here and is in its light already.
 * What it gives up is the shade of what is no part of the head, such as the brim of a hat, unless that is among its solids.
 */
import { outputTransformWgsl } from '@driftengine/core';
import { SHARED_WGSL } from './shared.ts';

export const drawWgsl = (samples: number): string => /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> places: array<vec4f>;
@group(0) @binding(2) var<storage, read> seeds: array<Seed>;
@group(0) @binding(3) var<storage, read> shaded: array<vec2u>;
${outputTransformWgsl(1, 0)}
struct Out {
  @builtin(position) at: vec4f,
  @location(0) color: vec3f,
  /* How much of a pixel it covers across. */
  @location(1) share: f32,
  @location(2) @interpolate(flat) own: vec2f,
}

@vertex
fn vertex(@builtin(vertex_index) corner: u32, @builtin(instance_index) hair: u32) -> Out {
  let along = u32(frame.counts.y);
  let s = corner / 2u;
  let side = f32(corner & 1u) * 2.0 - 1.0;
  let i = hair * along + s;
  let before = i - min(s, 1u);
  let after = i + min(along - 1u - s, 1u);
  let here = places[i];
  var out: Out;
  var color = shaded[i];
  let world = (frame.model * vec4f(here.xyz, 1.0)).xyz;
  if (color.y == 0u) {
    /* Hidden itself and not its neighbour: as the neighbour is. Hidden all three: no width, which is nothing drawn. */
    color = select(shaded[after], shaded[before], shaded[before].y != 0u);
    if (color.y == 0u) {
      out.at = frame.clip * vec4f(world, 1.0);
      return out;
    }
  }
  let way = (frame.model * vec4f(places[after].xyz - places[before].xyz, 0.0)).xyz;
  let toEye = frame.eye.xyz - world;
  let own = seeds[hair].own;
  /* As thick as it is nearly to its end, and then a point; and it comes out of the skin finer than it goes on. */
  let real = frame.color.w * own.y * min(1.0, (1.0 - here.w) * 5.0 + 0.12) * min(1.0, here.w * 12.0 + 0.4);
  let wide = max(real, frame.eye.w * length(toEye));
  out.at = frame.clip * vec4f(world + normalize(cross(way, toEye)) * side * wide * 0.5, 1.0);
  out.color = vec3f(unpack2x16float(color.x), unpack2x16float(color.y).x);
  out.share = real / wide;
  out.own = own.zw;
  return out;
}

struct Drawn {
  @location(0) color: vec4f,
${samples > 1 ? '  @builtin(sample_mask) mask: u32,\n' : ''}}

@fragment
fn fragment(in: Out) -> Drawn {
  const SAMPLES = ${samples}u;
  var out: Drawn;
  /* One sample more or less by a chance that is the hair's own, so that a third of a pixel is a third of many hairs. */
  let kept = min(SAMPLES, u32(floor(clamp(in.share, 0.0, 1.0) * f32(SAMPLES) + fract(in.own.x + frame.dims.z))));
  if (kept == 0u) { discard; }
${
  samples > 1
    ? `  let begins = u32(in.own.y * f32(SAMPLES)) % SAMPLES;
  let row = (1u << kept) - 1u;
  out.mask = ((row << begins) | (row >> (SAMPLES - begins))) & ((1u << SAMPLES) - 1u);
`
    : ''
}  out.color = vec4f(applyOutputTransform(in.color), 0.0);
  return out;
}
`;
