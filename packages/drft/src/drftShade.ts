/**
 * `SHDE`: a surface that light goes into, by its material's place in `MATL`. Added in 1.31, optional.
 *
 * Skin and hair are shaded otherwise than everything else, and a file that could not say so gave a person in chalk with a wig
 * of wire to whoever did not know their materials by name. A reader without this block draws them as plain surfaces.
 *
 * It lies ahead of `MATL`, so that whoever reads the file as it comes has it when the materials do.
 *
 *     0  u32  how many
 *    ..  40 bytes each: u32 material, u32 kind (1 skin, 2 hair), six f32, i32 the picture that goes with it or -1, u32 nought
 *
 * Skin's numbers are the colour of what travels under it, three, how far in metres, and how much shows through a thin part. Hair's are
 * how far the scales tilt in radians, how much is scattered from strand to strand, and how much comes through from behind.
 */
import { DrftError } from './drftFormat.ts';
import type { DrftMaterial, DrftShade } from './drftFormat.ts';

const ENTRY = 40;

export function buildShades(materials: readonly DrftMaterial[]): Uint8Array | null {
  const shaded = materials.flatMap(({ shade }, i) => (shade == null ? [] : [[i, shade] as const]));
  if (shaded.length === 0) return null;
  const bytes = new Uint8Array(4 + shaded.length * ENTRY);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, shaded.length, true);
  shaded.forEach(([material, shade], i) => {
    const at = 4 + i * ENTRY;
    view.setUint32(at, material, true);
    view.setUint32(at + 4, shade.kind === 'skin' ? 1 : 2, true);
    const numbers =
      shade.kind === 'skin'
        ? [...shade.scatterColor, shade.radius, shade.transmission]
        : [shade.shift, shade.scatter, shade.backlit];
    numbers.forEach((one, k) => view.setFloat32(at + 8 + k * 4, one, true));
    view.setInt32(at + 32, shade.kind === 'hair' ? shade.map : -1, true);
  });
  return bytes;
}

/** By material. A kind that is not known is left out, and its material is a plain surface. */
export function readShades(
  buffer: ArrayBufferLike,
  offset: number,
  byteLength: number,
): ReadonlyMap<number, DrftShade> {
  const view = new DataView(buffer as ArrayBuffer, offset, byteLength);
  const count = byteLength < 4 ? 0 : view.getUint32(0, true);
  if (byteLength < 4 + count * ENTRY)
    throw new DrftError(`SHDE says ${count} surfaces and ends before the last of them`);
  const out = new Map<number, DrftShade>();
  for (let i = 0; i < count; i++) {
    const at = 4 + i * ENTRY;
    const of = (k: number): number => view.getFloat32(at + 8 + k * 4, true);
    const kind = view.getUint32(at + 4, true);
    if (kind === 1)
      out.set(view.getUint32(at, true), {
        kind: 'skin',
        scatterColor: [of(0), of(1), of(2)],
        radius: of(3),
        transmission: of(4),
      });
    else if (kind === 2)
      out.set(view.getUint32(at, true), {
        kind: 'hair',
        shift: of(0),
        scatter: of(1),
        backlit: of(2),
        map: view.getInt32(at + 32, true),
      });
  }
  return out;
}

export const withShades = (
  materials: readonly DrftMaterial[],
  shades: ReadonlyMap<number, DrftShade> | null,
): DrftMaterial[] =>
  materials.map((one, i) => {
    const shade = shades?.get(i);
    return shade === undefined ? one : { ...one, shade };
  });
