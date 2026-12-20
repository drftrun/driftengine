/**
 * How finely each mesh's points are counted, so that a step is the same length wherever it stands.
 *
 * **One step for everything that can share an edge.** Two meshes cut from one surface round a point they
 * share to the same place only if they count in the same steps, so a step is chosen for the whole scene and
 * turned into each mesh's own units by how much its node enlarges it. A skinned mesh stands where its joints
 * put it and not its node, so those share a step among themselves, in the units they are written in.
 */
import type { GltfDocument } from '../gltf.ts';
import { localMatrix } from '../gltf.ts';
import { accessorFloats } from '../gltfAccessor.ts';
import { stepPower } from './lattice.ts';

/** Steps across a model: a person in 0.03 mm, a street in 2 mm. */
const STEPS = 16;

export interface PositionPowers {
  /** The power of two each mesh counts in, by its place in the document. */
  readonly of: readonly number[];
  /** The most a point moves, in the scene's units. */
  readonly error: number;
}

export function positionPowers(
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  asked?: number,
): PositionPowers {
  const meshes = doc.meshes ?? [];
  const scale = new Float64Array(meshes.length);
  const skinned = new Uint8Array(meshes.length);
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  const bounds = meshes.map((mesh) => boundsOf(doc, buffers, mesh.primitives));
  const seen = new Set<number>();
  const walk = (at: number, above: readonly number[]): void => {
    const node = doc.nodes?.[at];
    if (node === undefined || seen.has(at)) return;
    seen.add(at);
    const world = times(above, localMatrix(node));
    if (node.mesh !== undefined && node.mesh < meshes.length) {
      const m = node.mesh;
      if (node.skin !== undefined) skinned[m] = 1;
      const long = [0, 1, 2].map((c) =>
        Math.hypot(world[c * 4] as number, world[c * 4 + 1] as number, world[c * 4 + 2] as number),
      );
      scale[m] = Math.max(scale[m] as number, ...long);
      if (node.skin === undefined) reach(box, bounds[m] as number[], world);
    }
    for (const child of node.children ?? []) walk(child, world);
  };
  const roots = doc.scenes?.[doc.scene ?? 0]?.nodes ?? [...(doc.nodes ?? []).keys()];
  for (const root of roots) walk(root, IDENTITY);

  const own = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  bounds.forEach((each, m) => {
    if (skinned[m] === 1) reach(own, each, IDENTITY);
  });
  const power = (span: number): number =>
    asked !== undefined ? stepPower(asked) : Math.ceil(Math.log2(span > 0 ? span : 1)) - STEPS;
  const inScene = power(across(box));
  const inSkin = power(across(own));
  const of = meshes.map((_, m) => {
    if (skinned[m] === 1) return inSkin;
    /* A mesh nothing stands anywhere is in units nobody has said: its own size then. */
    if (scale[m] === 0) return power(across(bounds[m] as number[]));
    return Math.floor(Math.log2(2 ** inScene / (scale[m] as number)));
  });
  const any = (one: number): boolean => skinned.includes(one);
  const widest = Math.max(any(1) ? inSkin : -Infinity, any(0) ? inScene : -Infinity);
  return { of, error: Number.isFinite(widest) ? 2 ** (widest - 1) : 0 };
}

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function times(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 4; k++) {
        out[c * 4 + r] =
          (out[c * 4 + r] as number) + (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
      }
    }
  }
  return out;
}

function boundsOf(
  doc: GltfDocument,
  buffers: readonly Uint8Array[],
  primitives: readonly { attributes: Record<string, number> }[],
): number[] {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const { attributes } of primitives) {
    const index = attributes['POSITION'];
    if (index === undefined) continue;
    /* Read rather than taken from `min` and `max`, which a file is free to have wrong. */
    const at = accessorFloats(doc, buffers, index, 'POSITION');
    for (let i = 0; i < at.length; i++) {
      const k = i % 3;
      const value = at[i] as number;
      if (value < (box[k] as number)) box[k] = value;
      if (value > (box[k + 3] as number)) box[k + 3] = value;
    }
  }
  return box;
}

/** `box` grown to hold the corners of `by`, each through `world`. */
function reach(box: number[], by: readonly number[], world: readonly number[]): void {
  if (!((by[0] as number) <= (by[3] as number))) return;
  for (let corner = 0; corner < 8; corner++) {
    const p = [0, 1, 2].map((k) => by[k + (corner & (1 << k) ? 3 : 0)] as number);
    for (let k = 0; k < 3; k++) {
      const value =
        (world[k] as number) * (p[0] as number) +
        (world[4 + k] as number) * (p[1] as number) +
        (world[8 + k] as number) * (p[2] as number) +
        (world[12 + k] as number);
      box[k] = Math.min(box[k] as number, value);
      box[k + 3] = Math.max(box[k + 3] as number, value);
    }
  }
}

const across = (box: readonly number[]): number =>
  Math.max(0, ...[0, 1, 2].map((k) => (box[k + 3] as number) - (box[k] as number)));
