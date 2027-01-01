/**
 * Lamps that end before anything. One responsibility: to say which lamp of a level gives no light because its radius stops short
 * of every mesh, and how far the nearest one is. The bake would trace it for nothing and the page would be dark without a word.
 */
import type { BakeLamp, BakeMesh } from './scene.ts';

/** The least and the most along each way: six numbers. */
type Box = readonly number[];

const EMPTY = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] as const;

/** What to tell whoever bakes, or null where every lamp reaches something or there is nothing to reach. */
export function lampsShort(lamps: readonly BakeLamp[], meshes: readonly BakeMesh[]): string | null {
  const boxes = meshes.flatMap(boxesOf);
  if (boxes.length === 0) return null;
  const short = lamps.filter((lamp) => away(lamp, boxes) > lamp.radius);
  const [first] = short;
  if (first === undefined) return null;
  const at = [first.x, first.y, first.z].map(rounded).join(', ');
  const one = short.length === 1;
  return (
    `${short.length} ${one ? 'lamp ends' : 'lamps end'} before anything and ${one ? 'gives' : 'give'} no light: the one at ${at} has a ` +
    `radius of ${rounded(first.radius)} m and the nearest mesh is ${away(first, boxes).toFixed(1)} m away. Give it a larger "radius"`
  );
}

const rounded = (v: number): number => Number(v.toFixed(2));

/** Where a mesh is, once for each place it stands at. */
function boxesOf({ mesh: { positions }, copies }: BakeMesh): Box[] {
  if (positions.length === 0) return [];
  const own: number[] = [...EMPTY];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    own[k] = Math.min(own[k]!, positions[i]!);
    own[3 + k] = Math.max(own[3 + k]!, positions[i]!);
  }
  return copies === undefined ? [own] : copies.map((at) => moved(own, at));
}

/** A box round the eight corners of another one that is moved. Turned, it is a little larger than what is in it, and never smaller. */
function moved(own: Box, at: Float32Array): Box {
  const box: number[] = [...EMPTY];
  for (let corner = 0; corner < 8; corner++) {
    const [x, y, z] = [0, 1, 2].map((k) => own[(corner >> k) & 1 ? 3 + k : k]!) as [
      number,
      number,
      number,
    ];
    for (let k = 0; k < 3; k++) {
      const v = at[k]! * x + at[4 + k]! * y + at[8 + k]! * z + at[12 + k]!;
      box[k] = Math.min(box[k]!, v);
      box[3 + k] = Math.max(box[3 + k]!, v);
    }
  }
  return box;
}

/** How far a lamp is from the nearest box: what is in it may be farther and is never nearer, so no lamp is named that reaches something. */
function away({ x, y, z }: BakeLamp, boxes: readonly Box[]): number {
  let least = Infinity;
  for (const box of boxes) {
    const [a, b, c] = [x, y, z].map((v, k) => Math.max(box[k]! - v, 0, v - box[3 + k]!)) as [
      number,
      number,
      number,
    ];
    least = Math.min(least, Math.hypot(a, b, c));
  }
  return least;
}
