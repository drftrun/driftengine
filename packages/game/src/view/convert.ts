/**
 * A model file of any format the engine reads, as the engine's own container.
 *
 * The same steps the baker takes, at load: for a file a person dropped in this minute. A game that ships has its
 * models baked when it is exported, and then this is never called.
 */
import {
  assetCandidates,
  browserInflate,
  browserInflateRaw,
  dropDefaultAttributes,
  extensionOf,
  identifyTexture,
  orientMeshes,
  placeholderTexture,
  prepareFbxInflate,
  prepareZipInflate,
  readModel,
  weldMesh,
} from '@driftengine/assets';
import { writeDrft } from '@driftengine/drft';
import type { DrftMaterial, DrftTextureSource } from '@driftengine/drft';

export interface ConvertRequest {
  readonly name: string;
  readonly bytes: ArrayBuffer;
  /** The files the project has beside it, such as an `.obj`'s `.mtl`, by name. */
  readonly beside: Readonly<Record<string, ArrayBuffer>>;
}

export type ConvertReply =
  | { readonly ok: true; readonly drft: ArrayBuffer }
  | { readonly ok: false; readonly reason: string };

export async function convertModel({ name, bytes, beside }: ConvertRequest): Promise<ArrayBuffer> {
  const near = async (named: string): Promise<Uint8Array | null> => {
    for (const candidate of assetCandidates(named)) {
      const found = beside[candidate.split('/').at(-1) ?? candidate];
      if (found !== undefined) return new Uint8Array(found);
    }
    return null;
  };
  const extension = extensionOf(name);
  const inflate = extension === '.fbx' ? await prepareFbxInflate(bytes, browserInflate) : undefined;
  const inflateRaw =
    extension === '.3mf' ? await prepareZipInflate(bytes, browserInflateRaw) : undefined;
  const read = await readModel({
    name,
    bytes: new Uint8Array(bytes),
    beside: near,
    bareSkeletons: true,
    ...(inflate === undefined ? {} : { inflate }),
    ...(inflateRaw === undefined ? {} : { inflateRaw }),
  });

  const oriented =
    read.declaredUp === undefined ? read.meshes : orientMeshes(read.meshes, read.declaredUp);
  const animated = (read.skins?.length ?? 0) > 0;
  const textures: DrftTextureSource[] = [];
  for (const { name: picture, bytes: carried } of read.textures ?? []) {
    const image = carried ?? (await near(picture));
    textures.push(
      image === null ? placeholderTexture(picture) : identifyTexture(picture, image, []),
    );
  }
  return writeDrft({
    /* Welding a rig's mesh is safe, its joints being part of what makes two corners the same. */
    meshes: oriented.map((mesh) => dropDefaultAttributes(weldMesh(mesh))),
    ...(read.materials === undefined ? {} : { materials: read.materials as DrftMaterial[] }),
    ...(textures.length === 0 ? {} : { textures }),
    ...(animated ? { skins: read.skins, clips: read.clips } : {}),
  });
}
