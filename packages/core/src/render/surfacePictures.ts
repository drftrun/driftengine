/**
 * The pictures of a surface made by code, `SurfaceMaterial.pictures`, and where each is bound.
 *
 * **They stand where the material's own maps would.** The lit stage has no texture binding to spare on
 * either backend (`textureUnitBudget.test.ts`), and a surface made by code says its own normal, roughness,
 * metal and glow, so the slots those maps are read from are free: the first picture is the model's map,
 * as it always was, and the next three take the normal, the ORM and the emissive map's. Each is a
 * texture of its own, of any size, format and wrapping, and each may be an array whose layers the code
 * picks, so one slot holds as many pictures of one size as an array does.
 *
 * What it gives up: a material whose code has four pictures has no normal, ORM or emissive map beside
 * them. One that names both keeps the picture, and its own map is read as white: `roughnessScale`,
 * `metallicScale` and `emissiveScale` still say what the code is handed, and its normal is the mesh's.
 */
import type { SurfaceMaterial } from './surfaceTexture.ts';

/** The most pictures a surface made by code can have, beside the colour it is given. */
export const MOST_PICTURES = 4;

/** What a material binds in the four slots, and which of them are pictures, a bit each. */
export interface BoundMaps<Texture> {
  model: Texture | null;
  normal: Texture | null;
  orm: Texture | null;
  emissive: Texture | null;
  /** Bit 0 the model's map, 1 the normal's slot, 2 the ORM's, 3 the emissive's. */
  pictures: number;
}

export const noBoundMaps = <Texture>(): BoundMaps<Texture> => ({
  model: null,
  normal: null,
  orm: null,
  emissive: null,
  pictures: 0,
});

/** What `material` binds, into `out`. A material with no code of its own is its maps, whatever it lists. */
export function boundMapsOf<Texture>(
  material: SurfaceMaterial<Texture> | null,
  out: BoundMaps<Texture>,
): BoundMaps<Texture> {
  out.model = material?.modelMap ?? null;
  out.normal = material?.normal ?? null;
  out.orm = material?.orm ?? null;
  out.emissive = material?.emissive ?? null;
  out.pictures = out.model === null ? 0 : 1;
  const pictures = material?.model?.kind === 'custom' ? (material.pictures ?? null) : null;
  if (pictures === null) return out;
  if (pictures.length > MOST_PICTURES) {
    throw new Error(
      `setMaterial: ${MOST_PICTURES} pictures at most, not ${pictures.length}. More of one size go in ` +
        'the layers of one: createSurfaceTextureArray.',
    );
  }
  const [first, second, third, fourth] = pictures;
  if ((first ?? null) !== null) out.model = first as Texture;
  out.pictures = out.model === null ? 0 : 1;
  if ((second ?? null) !== null) {
    out.normal = second as Texture;
    out.pictures |= 2;
  }
  if ((third ?? null) !== null) {
    out.orm = third as Texture;
    out.pictures |= 4;
  }
  if ((fourth ?? null) !== null) {
    out.emissive = fourth as Texture;
    out.pictures |= 8;
  }
  return out;
}

/** Whether the slot of bit `bit` holds a picture, which the lit stage's own reads are to leave alone. */
export const isPicture = (maps: BoundMaps<unknown>, bit: 1 | 2 | 3): boolean =>
  ((maps.pictures >> bit) & 1) !== 0;

/** Whether the lit stage is to read the map the material itself names, be a picture in its place or not. */
export const namesMap = (map: unknown): boolean => map !== null && map !== undefined;
