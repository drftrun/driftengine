/**
 * A file that was read, as what writes it: change one thing of it and keep the rest.
 *
 * Whoever opens a file, adds a movement and writes it again has to hand over everything else that was in it, and a list of that
 * written by hand is out of date with the next kind of chunk. Three of them were, and lost a level's collision and light without a
 * word. This one names every field a file can be written from by its type, so one that is added and not carried does not compile.
 */
import { DrftError } from './drftFormat.ts';
import type { DrftAsset } from './drftRead.ts';
import type { DrftSource } from './drftWrite.ts';

/** How it is written and not what is in it: whoever writes says so. */
type HowWritten =
  'texturesFirst' | 'quantise' | 'pack' | 'precision' | 'lightPrecision' | 'morphNormals';

/** A file that was read, ready to be written again with one thing of it changed and all the rest kept. */
export function sourceOf(asset: DrftAsset, changed: Partial<DrftSource> = {}): DrftSource {
  if (asset.splats !== null && changed.splats === undefined)
    throw new DrftError(
      'sourceOf: this file has a capture in it, whose places only @driftengine/splats can read. Hand its splats over with what you change',
    );
  const some = <T>(list: readonly T[]): readonly T[] | undefined =>
    list.length > 0 ? list : undefined;
  const all: {
    readonly [Field in Exclude<keyof DrftSource, HowWritten>]-?: DrftSource[Field] | undefined;
  } = {
    head: asset.head,
    /* An assembly goes back as the copies it was written from: put out, it is most of a gigabyte. */
    meshes: asset.meshes.map((mesh, i) => asset.assemblies.get(i) ?? mesh),
    kit: some(asset.kit),
    materials: some(asset.materials),
    textures: some(asset.textures),
    substances: some(asset.substances),
    fields: some(asset.fields),
    networks: some(asset.networks),
    graphs: some(asset.graphs),
    colliders: some(asset.colliders),
    lods: some(asset.lods),
    levels: some(asset.levels),
    nodes: some(asset.nodes),
    instances: some(asset.instances),
    regions: some(asset.regions),
    lightVolume: asset.lightVolume ?? undefined,
    lightPages: some(asset.lightPages),
    lightBinds: some(asset.lightBinds),
    lightSamples: asset.lightSamples ?? undefined,
    shadows: some(asset.shadows),
    data: some(asset.data),
    lights: some(asset.lights),
    skins: some(asset.skins),
    clips: some(asset.clips),
    splats: undefined,
    dtex: some(asset.dtex),
    navigation: asset.navigation ?? undefined,
    entities: asset.entities ?? undefined,
  };
  const kept = Object.fromEntries(
    Object.entries({ ...all, ...changed }).filter(([, value]) => value !== undefined),
  );
  return kept as unknown as DrftSource;
}
