/** What of somebody can be dressed by itself, and the piece of their body that is it. */
import type { MeshData } from '@driftengine/drft';

/** Each by the name it is chosen by. */
export const ZONES = {
  skin: 'Skin',
  hair: 'Hair',
  top: 'Top',
  bottoms: 'Bottoms',
  shoes: 'Shoes',
  hands: 'Gloves',
  headwear: 'Headwear',
  trim: 'Trim',
  eyes: 'Eyes',
} as const;
export type Zone = keyof typeof ZONES;

/** A run of a body's triangles that is of one zone. */
export interface ZoneRun {
  readonly zone: Zone;
  readonly from: number;
  readonly count: number;
}

const ACROSS = {
  positions: 3,
  normals: 3,
  colors: 3,
  emissive: 1,
  roughness: 1,
  joints: 4,
  weights: 4,
  uvs: 2,
  tangents: 4,
} as const;

/** One zone as a mesh of its own, with the corners it uses and no others. Null where the body has none of it. */
export function zoneMesh(mesh: MeshData, runs: readonly ZoneRun[], zone: Zone): MeshData | null {
  return zonesMesh(mesh, runs, (one) => one === zone);
}

/** The part of a figure that is any of the zones asked for, as a mesh of its own: its skin, or all but its skin. */
export function zonesMesh(
  mesh: MeshData,
  runs: readonly ZoneRun[],
  keep: (zone: Zone) => boolean,
): MeshData | null {
  const own = runs.filter((one) => keep(one.zone) && one.count > 0);
  if (own.length === 0) return null;
  const at = new Map<number, number>();
  const indices: number[] = [];
  for (const { from, count } of own)
    for (let i = from; i < from + count; i += 1) {
      const corner = mesh.indices[i] as number;
      let now = at.get(corner);
      if (now === undefined) at.set(corner, (now = at.size));
      indices.push(now);
    }
  const pick = (from: Float32Array, wide: number): Float32Array => {
    const out = new Float32Array(at.size * wide);
    for (const [corner, now] of at)
      for (let k = 0; k < wide; k += 1) out[now * wide + k] = from[corner * wide + k] as number;
    return out;
  };
  const made: Record<string, Float32Array> = {};
  for (const [name, wide] of Object.entries(ACROSS)) {
    const from = mesh[name as keyof typeof ACROSS];
    if (from !== undefined) made[name] = pick(from, wide);
  }
  /*
   * How curved it is goes with skin alone, which is what reads it: left behind here, light told everybody's face a triangle at a time and every mouth in the sun had a ragged brown edge. On
   * anything else the same lane is how thick glass is.
   */
  if (mesh.channel !== undefined && own.every(({ zone }) => zone === 'skin'))
    made['channel'] = pick(mesh.channel, 4);
  return { ...(made as unknown as MeshData), indices: new Uint32Array(indices) };
}

/** Where a picture lies on a zone: its middle on the middle of it, so that what is printed on a shirt is on the chest. */
export function centred(mesh: MeshData): readonly [number, number, number] {
  let [low, high] = [Infinity, -Infinity];
  for (let i = 1; i < mesh.positions.length; i += 3) {
    low = Math.min(low, mesh.positions[i] as number);
    high = Math.max(high, mesh.positions[i] as number);
  }
  return [0, (low + high) / 2, 0];
}
