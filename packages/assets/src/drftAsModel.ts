/**
 * A `.drft` in the shape every other format is read in, so that a game which dresses its own meshes takes one by changing a file's name.
 *
 * Nothing is worked out again: a `.drft` is what came out of a reader once, already oriented, welded and with its frames. What the
 * other readers put in `carried` for the file as a whole, its colliders, regions and baked light, is there the same way.
 */
import { CODEC_BC, type DrftAsset, readDrft } from '@driftengine/drft';
import type { DrftCarried } from './gltfCarriedScene.ts';
import type { ModelImport } from './readModel.ts';

const MAGIC = [0x44, 0x52, 0x46, 0x54];
/** Whether these bytes are a `.drft`, whatever the file is called. */
export const isDrft = (bytes: Uint8Array): boolean => MAGIC.every((byte, i) => bytes[i] === byte);

/** Take a `.drft` where a game takes any other model, with no other change than the name of the file. */
export function drftAsModel(source: ArrayBuffer | DrftAsset): ModelImport {
  const asset = source instanceof ArrayBuffer ? readDrft(source) : source;
  const { head, meshes, materials, textures, substances, skins, clips, nodes, lights } = asset;
  const some = <T>(list: readonly T[]): readonly T[] | undefined =>
    list.length > 0 ? list : undefined;
  const packed = textures.filter(({ codec }) => codec === CODEC_BC);
  const carried: { [Field in keyof Required<DrftCarried>]: DrftCarried[Field] | undefined } = {
    name: head.name,
    unitScale: head.unitScale,
    noMaterials: materials.length === 0,
    noOutline: asset.lods.length === 0,
    entities: asset.entities ?? undefined,
    colliders: some(asset.colliders),
    regions: some(asset.regions),
    instances: some(asset.instances),
    fields: some(asset.fields),
    levels: some(asset.levels),
    outline: some(asset.lods),
    networks: some(asset.networks),
    graphs: some(asset.graphs),
    navigation: asset.navigation ?? undefined,
    lightVolume: asset.lightVolume ?? undefined,
    dtex: some(asset.dtex),
    lightPages: some(asset.lightPages),
    lightBinds: some(asset.lightBinds),
    lightSamples: asset.lightSamples ?? undefined,
    shadows: some(asset.shadows),
    data: some(asset.data),
  };
  return {
    meshes: [...meshes],
    warnings:
      packed.length === 0
        ? []
        : [
            `${packed.length} ${packed.length === 1 ? 'picture is' : 'pictures are'} packed for a graphics card (${packed[0]!.name}): hand them to DrftLoader, or read them with readBcPayload`,
          ],
    notes: [],
    /* A file is in metres by the scale it says, and what was read from another format was brought there as it was baked. */
    unitScale: head.unitScale,
    ...(materials.length === 0 ? {} : { materials: [...materials] }),
    ...(substances.length === 0 ? {} : { substances: [...substances] }),
    ...(textures.length === 0
      ? {}
      : { textures: textures.map(({ name, bytes }) => ({ name, bytes })) }),
    /* Always, and empty where there are none, as a glTF is answered: a game that asks how many there are asks both the same way. */
    skins,
    clips,
    ...(nodes.length === 0 ? {} : { nodes }),
    ...(lights.length === 0 ? {} : { lights }),
    carried: Object.fromEntries(
      Object.entries(carried).filter(([, value]) => value !== undefined),
    ) as unknown as DrftCarried,
  };
}
