import type { SunShade } from '../../sunShade.ts';
import type { WaterShade } from '../../waterShade.ts';
import type { UniformFields } from './scatterPass.ts';
import type { UniformRing } from './uniformRing.ts';

/**
 * What stands before the sun and the lamps, for the passes that are no mesh, on WebGPU: `shaders/sunShade.ts` written into a
 * block by name, and its map bound. The numbers are `sunShade.ts`'s and `waterShade.ts`'s, which both backends upload.
 */

/** Where a stage's generated bindings put a map and the sampler it is read with. */
export interface MapBinding {
  readonly texture: number;
  readonly sampler: number;
}

/** A map of depths, a layer for each: read texel for texel, so nothing filters it. */
export function shadowMapLayout(
  at: MapBinding,
  visibility: GPUShaderStageFlags,
): GPUBindGroupLayoutEntry[] {
  return [
    {
      binding: at.texture,
      visibility,
      texture: { sampleType: 'unfilterable-float', viewDimension: '2d-array' },
    },
    { binding: at.sampler, visibility, sampler: { type: 'non-filtering' } },
  ];
}

export function shadowMapEntries(
  at: MapBinding,
  view: GPUTextureView,
  sampler: GPUSampler,
): GPUBindGroupEntry[] {
  return [
    { binding: at.texture, resource: view },
    { binding: at.sampler, resource: sampler },
  ];
}

const words = (fields: UniformFields, name: string): number => (fields[name]?.offset ?? -4) / 4;

/** Into a block staged as floats, with the same bytes as integers. Null shades nothing. */
export function writeSunShade(
  fields: UniformFields,
  f: Float32Array,
  i: Int32Array,
  shade: SunShade | null,
): void {
  const numbers = words(fields, 'uSunShade');
  if (numbers < 0) return;
  if (shade === null) {
    f[numbers] = 0;
    return;
  }
  f.set(shade.numbers, numbers);
  if ((shade.numbers[0] as number) <= 0) return;
  f.set(shade.reach, words(fields, 'uSunShadeReach'));
  i[words(fields, 'uSunShadeLayers')] = shade.layers;
  f.set(shade.matrix, words(fields, 'uSunShadeMatrix'));
  f.set(shade.moving, words(fields, 'uSunShadeMoving'));
}

/** Into one slot of a ring. */
export function writeSunShadeSlot(
  ring: UniformRing,
  slot: number,
  fields: UniformFields,
  shade: SunShade,
): void {
  const at = (name: string): number => fields[name]?.offset ?? 0;
  ring.writeFloats(slot, at('uSunShade'), shade.numbers);
  if ((shade.numbers[0] as number) <= 0) return;
  ring.writeFloats(slot, at('uSunShadeReach'), shade.reach);
  ring.writeInt(slot, at('uSunShadeLayers'), shade.layers);
  ring.writeFloats(slot, at('uSunShadeMatrix'), shade.matrix);
  ring.writeFloats(slot, at('uSunShadeMoving'), shade.moving);
}

/** The lamps' maps, into the same block: arrays of `vec4`, which lie in a block as they lie here. */
export function writeWaterShade(fields: UniformFields, f: Float32Array, shade: WaterShade): void {
  f.set(shade.still, words(fields, 'uLampShade'));
  f.set(shade.stillAt, words(fields, 'uLampShadeAt'));
  f.set(shade.live, words(fields, 'uLiveShade'));
  f.set(shade.liveAt, words(fields, 'uLiveShadeAt'));
}
