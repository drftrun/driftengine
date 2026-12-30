/**
 * `LPRB`: the light at places in the air, for whoever walks through them. Added in 1.31.
 *
 * A page lights what the light was baked on; a character has no page and would be lit by whatever the environment says, which
 * is the same in the cellar and at the door. So the light that arrives is kept at places somebody may stand, each as the nine
 * coefficients a colour that `setAmbientSH` takes, and what is drawn there is given the ones nearest to it (`lightAt`).
 *
 * Optional: without them things that move are lit as they always were.
 *
 *     0  u32  how many places
 *     4  u32  what light is in them, the bits of `LIGHT_HOLDS`
 *     8  f32 × 3 a place
 *    ..  27 half floats a place: the nine coefficients, red, green and blue of each
 */
import { DrftError, align } from './drftFormat.ts';
import { floatOf, halfOf } from './half.ts';
import { LIGHT_HOLDS, type LightKind } from './drftLightPage.ts';

/** The light at places in the air, for whoever walks through them. */
export interface DrftLightSamples {
  /** Three numbers a place. */
  readonly positions: Float32Array;
  /** Twenty-seven numbers a place. */
  readonly light: Float32Array;
  readonly holds: readonly LightKind[];
}

/** Numbers a place: nine coefficients of three colours. */
export const LIGHT_SAMPLE = 27;

/** The `LPRB` block, for whoever writes a container without `writeDrft`. */
export function buildLightSamples({ positions, light, holds }: DrftLightSamples): Uint8Array {
  const count = positions.length / 3;
  if (!Number.isInteger(count) || light.length !== count * LIGHT_SAMPLE)
    throw new DrftError(
      `${positions.length} numbers of places have ${light.length} of light, and ${LIGHT_SAMPLE} go with each three`,
    );
  const out = new Uint8Array(align(8 + count * (12 + LIGHT_SAMPLE * 2)));
  const view = new DataView(out.buffer);
  view.setUint32(0, count, true);
  view.setUint32(
    4,
    holds.reduce((bits, kind) => bits | LIGHT_HOLDS[kind], 0),
    true,
  );
  positions.forEach((x, i) => view.setFloat32(8 + i * 4, x, true));
  const from = 8 + count * 12;
  light.forEach((x, i) => view.setUint16(from + i * 2, halfOf(x), true));
  return out;
}

/** What `buildLightSamples` wrote. */
export function readLightSamples(
  buffer: ArrayBufferLike,
  offset: number,
  byteLength: number,
): DrftLightSamples {
  if (byteLength < 8) throw new DrftError('LPRB is too short to hold its count');
  const view = new DataView(buffer, offset, byteLength);
  const count = view.getUint32(0, true);
  const bits = view.getUint32(4, true);
  if (8 + count * (12 + LIGHT_SAMPLE * 2) > byteLength)
    throw new DrftError(`LPRB says ${count} places and has fewer`);
  const from = 8 + count * 12;
  return {
    positions: Float32Array.from({ length: count * 3 }, (_, i) => view.getFloat32(8 + i * 4, true)),
    light: Float32Array.from({ length: count * LIGHT_SAMPLE }, (_, i) =>
      floatOf(view.getUint16(from + i * 2, true)),
    ),
    holds: (Object.keys(LIGHT_HOLDS) as LightKind[]).filter((kind) => bits & LIGHT_HOLDS[kind]),
  };
}
