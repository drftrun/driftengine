/**
 * A mesh held by bones as another one is. One responsibility: what each of its corners is held by, out of the nearest place on the other.
 *
 * **The place is on a face and not a corner of it**: told by the nearest corner, a shoe over a coarse foot had steps in its bend as wide as that foot's
 * triangles. What it gives up is what lies farther from it than `REACH`, which is refused. What would make it wrong
 * is two limbs that lie on each other as they were built, where the nearest skin may be the other one's.
 */
import type { MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { sheetOf } from './garment/cut.ts';
import { nearestOn } from './garment/holds.ts';
import { bonesOf } from './garment/sew.ts';

/** How far a place is looked for, nearest first, in metres. */
const REACH = [0.03, 0.12, 0.5];

export function heldLike(mesh: MeshData, others: readonly MeshData[]): MeshData {
  const sheets = others.map((one) => sheetOf(one));
  const count = mesh.positions.length / 3;
  const held: ReadonlyMap<number, number>[] = Array.from({ length: count });
  let left = Array.from({ length: count }, (_, i) => i);
  for (const reach of REACH) {
    if (left.length === 0) break;
    const near = sheets.map((sheet) => nearestOn(sheet, reach));
    left = left.filter((i) => {
      const at = mesh.positions.subarray(i * 3, i * 3 + 3) as unknown as [number, number, number];
      const found = near
        .flatMap((ask) => ask(...at) ?? [])
        .map((one) => ({ one, far: Math.hypot(...one.at.map((x, c) => x - at[c]!)) }))
        .sort((a, b) => a.far - b.far)[0];
      if (found !== undefined) held[i] = found.one.held;
      return found === undefined;
    });
  }
  if (left.length > 0)
    throw new Refusal(
      `${left.length} of its corners are more than ${REACH.at(-1)} m from what it is to be held like`,
      {
        fix: 'Put it where it goes first, with "move"',
      },
    );
  const { joints2: _, weights2: __, ...bare } = mesh;
  return { ...bare, ...bonesOf(held) };
}
