/**
 * Baked light in the GPU-driven pipeline: where on a page a vertex is, in the one number a vertex has for it, and the pages as one texture.
 *
 * **One float a vertex and not two**, since every scene pays for it and most have no page. The two coordinates are sixteen bits or nearly each, so the finest page,
 * 4096 across, is met to an eighth of a texel. What it gives up: pages of one size in one scene, as they are layers of one texture; and glass, which wears none.
 */
import type { LightmapPage } from '../lightmap.ts';
import { LIGHTMAP_LAYERS, lightmapTexels } from '../lightmap.ts';

/**
 * The bits of a float that is neither nothing nor no number, so that no device flushes one or makes it another on the way: across goes from 128 to 32,639 in the
 * upper half and up from 0 to 65,535 in the lower.
 */
const [LEAST, MOST, HIGH] = [128, 32639, 65535];
/* `GPUTextureUsage`, which nothing that is tested without a device has. */
const [SAMPLED, WRITTEN] = [0x04, 0x02];
const bits = new DataView(new ArrayBuffer(4));
const within = (x: number): number => Math.min(1, Math.max(0, x));

/** A place on a page, from 0 to 1 each way, in one float. Nought is no place, which is what a mesh without light has. */
export function packLightUv(u: number, v: number): number {
  const across = Math.round(LEAST + within(u) * (MOST - LEAST));
  bits.setUint32(0, (across << 16) | Math.round(within(v) * HIGH));
  return bits.getFloat32(0);
}

/** And back, as the shader reads it. */
export function unpackLightUv(packed: number): readonly [number, number] {
  bits.setFloat32(0, packed);
  const word = bits.getUint32(0);
  return [((word >>> 16) - LEAST) / (MOST - LEAST), (word & HIGH) / HIGH];
}

/** The same in the shading pass, with the page's light added to what a surface gives back. */
export const LIGHT_PAGES_WGSL = /* wgsl */ `
fn lightUvOf(vertex: u32) -> vec2<f32> {
  let word = bitcast<u32>(vertices[vertex * VERTEX_FLOATS + 12u]);
  return vec2<f32>(
    (f32(word >> 16u) - ${LEAST}.0) / ${MOST - LEAST}.0,
    f32(word & ${HIGH}u) / ${HIGH}.0,
  );
}

/* A texel's rgb9e5 word out of its four bytes: 'bakedIrradianceAt' of the forward path. */
fn pageLightAt(texel: vec2<i32>, layer: i32) -> vec3<f32> {
  let bytes = vec4<u32>(textureLoad(lightPages, texel, layer, 0) * 255.0 + 0.5);
  let word = bytes.x | (bytes.y << 8u) | (bytes.z << 16u) | (bytes.w << 24u);
  let scale = exp2(f32(word >> 27u) - 24.0);
  return vec3<f32>(f32(word & 511u), f32((word >> 9u) & 511u), f32((word >> 18u) & 511u)) * scale;
}

/* The light a page has at a place, answered by the normal: 'modelBaked' of the forward path, texel for texel. */
fn bakedLight(page: u32, at: vec2<f32>, n: vec3<f32>) -> vec3<f32> {
  let size = vec2<i32>(textureDimensions(lightPages, 0).xy);
  let texel = at * vec2<f32>(size) - 0.5;
  let corner = floor(texel);
  let f = texel - corner;
  let last = size - 1;
  let lo = clamp(vec2<i32>(corner), vec2<i32>(0), last);
  let hi = clamp(vec2<i32>(corner) + 1, vec2<i32>(0), last);
  let light = i32(page * ${LIGHTMAP_LAYERS}u);
  let irradiance = mix(
    mix(pageLightAt(lo, light), pageLightAt(vec2<i32>(hi.x, lo.y), light), f.x),
    mix(pageLightAt(vec2<i32>(lo.x, hi.y), light), pageLightAt(hi, light), f.x),
    f.y,
  );
  let way = light + 1;
  let direction = mix(
    mix(textureLoad(lightPages, lo, way, 0), textureLoad(lightPages, vec2<i32>(hi.x, lo.y), way, 0), f.x),
    mix(textureLoad(lightPages, vec2<i32>(lo.x, hi.y), way, 0), textureLoad(lightPages, hi, way, 0), f.x),
    f.y,
  );
  let d = direction * 2.0 - 1.0;
  return irradiance * max(dot(d.xyz, n) + d.w, 0.0);
}
`;

/** Every page as the layers of one texture, or a single dark texel where there are none, so that the layout is the same either way. */
export function uploadLightPages(device: GPUDevice, pages: readonly LightmapPage[]): GPUTexture {
  const [first] = pages;
  const [width, height] = first === undefined ? [1, 1] : [first.width, first.height];
  const texture = device.createTexture({
    label: 'gpu-driven light pages',
    size: [width, height, Math.max(1, pages.length) * LIGHTMAP_LAYERS],
    format: 'rgba8unorm',
    usage: SAMPLED | WRITTEN,
  });
  for (const [p, page] of pages.entries())
    /* A page's second light is the forward path's alone: here a page is as it was baked. */
    for (const [layer, texels] of lightmapTexels(page).layers.slice(0, LIGHTMAP_LAYERS).entries())
      device.queue.writeTexture(
        { texture, origin: [0, 0, p * LIGHTMAP_LAYERS + layer] },
        texels as Uint8Array<ArrayBuffer>,
        { bytesPerRow: width * 4, rowsPerImage: height },
        [width, height, 1],
      );
  return texture;
}

/** Refuses pages that are not of one size, by which one is not. */
export function checkLightPages(pages: readonly LightmapPage[]): void {
  const [first] = pages;
  for (const [p, { width, height }] of pages.entries())
    if (first !== undefined && (width !== first.width || height !== first.height))
      throw new Error(
        `[driftengine] the gpu-driven pass takes light pages of one size: page ${p} is ${width} by ${height}, and the first is ${first.width} by ${first.height}`,
      );
}
