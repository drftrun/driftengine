/**
 * Where on its images a glTF material puts a mesh: which of the mesh's coordinates it reads, and
 * `KHR_texture_transform`'s move, turn and scale of them, laid into the coordinates themselves.
 *
 * **One placement a material, where glTF has one an image**, because this engine's maps share one set of
 * coordinates. The colour's is taken, or the first of the others where there is no colour, and a material
 * whose images are placed apart is said by name. What that gives up is a detail map tiled over a texture;
 * `SurfaceMaterial.detail` is where the engine has one.
 *
 * A quantising exporter leans on this: it keeps coordinates as small whole numbers and gives every image
 * the scale that undoes it.
 */
import type { GltfMaterial, GltfTextureInfo } from './gltf.ts';

export interface Placement {
  /** Which `TEXCOORD_n` is read. */
  readonly set: number;
  /** `u' = a·u + b·v + x`, `v' = c·u + d·v + y`, as [a, b, x, c, d, y]; or null for coordinates as they are. */
  readonly by: readonly [number, number, number, number, number, number] | null;
}

const AS_IT_IS: Placement = { set: 0, by: null };

function placementOf(info: GltfTextureInfo): Placement {
  const moved = info.extensions?.KHR_texture_transform;
  const set = moved?.texCoord ?? info.texCoord ?? 0;
  if (moved === undefined) return { set, by: null };
  const [x = 0, y = 0] = moved.offset ?? [];
  const [sx = 1, sy = 1] = moved.scale ?? [];
  /* Turned as the image is looked at, with its first row at the top: the extension's words, and what
     every renderer does, where its sample code written by columns would turn it the other way. */
  const [cos, sin] = [Math.cos(moved.rotation ?? 0), Math.sin(moved.rotation ?? 0)];
  const by = [cos * sx, sin * sy, x, -sin * sx, cos * sy, y] as const;
  const still = by.every((value, i) => value === [1, 0, 0, 0, 1, 0][i]);
  return { set, by: still ? null : by };
}

/** The placement `material`'s images share, and whether they do. */
export function sharedPlacement(material: GltfMaterial | undefined): {
  readonly placement: Placement;
  readonly shared: boolean;
} {
  const pbr = material?.pbrMetallicRoughness;
  const images = [
    pbr?.baseColorTexture,
    material?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture,
    pbr?.metallicRoughnessTexture,
    material?.normalTexture,
    material?.emissiveTexture,
  ].filter((info) => info !== undefined);
  const [first, ...rest] = images.map(placementOf);
  if (first === undefined) return { placement: AS_IT_IS, shared: true };
  const said = JSON.stringify(first);
  return { placement: first, shared: rest.every((each) => JSON.stringify(each) === said) };
}

/** Move `uvs` as `placement` says, in place. */
export function place(uvs: Float32Array, { by }: Placement): void {
  if (by === null) return;
  const [a, b, x, c, d, y] = by;
  for (let i = 0; i < uvs.length; i += 2) {
    const u = uvs[i] as number;
    const v = uvs[i + 1] as number;
    uvs[i] = a * u + b * v + x;
    uvs[i + 1] = c * u + d * v + y;
  }
}
