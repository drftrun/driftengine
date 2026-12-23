/**
 * A mesh's morph targets as the texture both backends read them from: a texel for each target of each vertex, where it takes the point and,
 * in the fourth number, how far it turns the surface.
 *
 * Three small numbers in one: ten bits for each way, over the widest of the mesh, and nought exactly nought. They are kept clear of what a
 * device may take for no number or for nothing at all, which any pattern of bits a float can have would not be. What that costs is a
 * thousandth of the widest turn at most, a seventeenth of a degree where a target turns the skin by a right angle.
 */
import type { MeshData } from '@driftengine/drft';
import { morphNormals } from '../geometry/morphNormals.ts';
import { morphTextureRows, morphTextureWidth } from './skinPalette.ts';

export interface MorphTexels {
  readonly width: number;
  readonly rows: number;
  /** Floats a texel: four, or three where nothing is turned and the format has three. */
  readonly lanes: 3 | 4;
  readonly texels: Float32Array<ArrayBuffer>;
  /** What the turns are measured in, or nought where there are none. */
  readonly normalScale: number;
  readonly targetCount: number;
  readonly arcs: readonly number[];
}

/** The most a way is counted in, either way from nought. */
export const MORPH_TURN_STEPS = 511;
/** The least float that is a number of its own on every device, as bits: counted from there, no turn is a nought or an infinity. */
export const MORPH_TURN_BASE = 0x00800000;

/** Null for a mesh that has none. `lanes` is the fewest the backend's format has, and `maxRows` how tall its textures are. */
export function morphTexels(data: MeshData, lanes: 3 | 4, maxRows?: number): MorphTexels | null {
  const { morphTargets, morphTargetCount: targetCount, morphArcs: arcs = [] } = data;
  if (morphTargets === undefined || targetCount === undefined) return null;
  const vertices = data.positions.length / 3;
  const width = morphTextureWidth(vertices, targetCount);
  const rows = morphTextureRows(vertices, targetCount, maxRows);
  const turns = data.morphNormals === undefined ? morphNormals([data])[0] : data.morphNormals;
  let normalScale = 0;
  if (turns != null) for (const each of turns) normalScale = Math.max(normalScale, Math.abs(each));
  /* No turn that is none a number, or the whole mesh would go with it. */
  if (!Number.isFinite(normalScale)) normalScale = 0;
  const wide = normalScale > 0 ? 4 : lanes;
  /* The whole rectangle, since a short last row is what an upload walks off the end of. */
  const texels = new Float32Array(width * rows * wide);
  const bits = new Uint32Array(texels.buffer);
  const count = vertices * targetCount;
  for (let i = 0; i < count; i += 1) {
    texels[i * wide] = morphTargets[i * 3] as number;
    texels[i * wide + 1] = morphTargets[i * 3 + 1] as number;
    texels[i * wide + 2] = morphTargets[i * 3 + 2] as number;
    if (!(normalScale > 0) || turns == null) continue;
    let packed = 0;
    for (let c = 2; c >= 0; c -= 1)
      packed =
        packed * 1024 +
        Math.round(((turns[i * 3 + c] as number) / normalScale) * MORPH_TURN_STEPS) +
        MORPH_TURN_STEPS;
    bits[i * 4 + 3] = packed + MORPH_TURN_BASE;
  }
  return { width, rows, lanes: wide, texels, normalScale, targetCount, arcs };
}
