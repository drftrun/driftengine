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
  colourOf,
  identifyTexture,
  looksLikeExr,
  orientMeshes,
  placeholderTexture,
  prepareFbxInflate,
  prepareZipInflate,
  rawTexture,
  readExr,
  readModel,
  weldMesh,
} from '@driftengine/assets';
import { writeDrft } from '@driftengine/drft';
import type { AnimationClip } from '@driftengine/drft';
import { autoRig, personMarks } from '../people/autoRig.ts';
import type { Mark } from '../people/autoRig.ts';
import type { DrftMaterial, DrftTextureSource } from '@driftengine/drft';

export interface ConvertRequest {
  readonly name: string;
  readonly bytes: ArrayBuffer;
  /** The files the project has beside it, such as an `.obj`'s `.mtl`, by name. */
  readonly beside: Readonly<Record<string, ArrayBuffer>>;
  /** Give a model that has no skeleton one, bound to its mesh: a person's laid in it, or these marks (`autoRig.ts`). */
  readonly rig?: boolean | readonly Mark[];
  /** Clips to carry beside its own: animations made by hand, as clips of its joints. */
  readonly clips?: readonly AnimationClip[];
}

export type ConvertReply =
  | { readonly ok: true; readonly drft: ArrayBuffer }
  | { readonly ok: false; readonly reason: string };

/** A model file of any format the engine reads, with its pictures, as `.drft`: what the player draws. */
export async function convertModel({
  name,
  bytes,
  beside,
  rig,
  clips,
}: ConvertRequest): Promise<ArrayBuffer> {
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
  /* Asked for, and only where it has none of its own. */
  const rigged =
    rig !== undefined && rig !== false && (read.skins?.length ?? 0) === 0
      ? autoRig(oriented, rig === true ? undefined : rig)
      : null;
  const animated = (read.skins?.length ?? 0) > 0;
  const textures: DrftTextureSource[] = [];
  for (const { name: picture, bytes: carried } of read.textures ?? []) {
    const image = carried ?? (await near(picture));
    /* An EXR is read before it is identified, since what it is deflated by only waits. */
    const light =
      image !== null && looksLikeExr(image) ? await readExr(image).catch(() => null) : null;
    textures.push(
      image === null
        ? placeholderTexture(picture)
        : light !== null
          ? rawTexture(picture, colourOf(light))
          : identifyTexture(picture, image, []),
    );
  }
  return writeDrft({
    /* Welding a rig's mesh is safe, its joints being part of what makes two corners the same. */
    meshes: (rigged?.meshes ?? oriented).map((mesh) => dropDefaultAttributes(weldMesh(mesh))),
    ...(read.materials === undefined ? {} : { materials: read.materials as DrftMaterial[] }),
    ...(textures.length === 0 ? {} : { textures }),
    ...(animated ? { skins: read.skins, clips: [...(read.clips ?? []), ...(clips ?? [])] } : {}),
    ...(rigged === null ? {} : { skins: [rigged.skin], clips: [] }),
  });
}

/**
 * Where a person's joints go in a model, standing as it was read: marks to be moved and added to before it is given a
 * skeleton. Null where it has one already, or no height to fit one to.
 */
export async function marksFor({ name, bytes, beside }: ConvertRequest): Promise<Mark[] | null> {
  const near = async (named: string): Promise<Uint8Array | null> => {
    for (const candidate of assetCandidates(named)) {
      const found = beside[candidate.split('/').at(-1) ?? candidate];
      if (found !== undefined) return new Uint8Array(found);
    }
    return null;
  };
  const extension = extensionOf(name);
  const inflate = extension === '.fbx' ? await prepareFbxInflate(bytes, browserInflate) : undefined;
  const read = await readModel({
    name,
    bytes: new Uint8Array(bytes),
    beside: near,
    bareSkeletons: true,
    ...(inflate === undefined ? {} : { inflate }),
  });
  if ((read.skins?.length ?? 0) > 0) return null;
  const oriented =
    read.declaredUp === undefined ? read.meshes : orientMeshes(read.meshes, read.declaredUp);
  return personMarks(oriented);
}
