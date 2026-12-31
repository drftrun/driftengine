/**
 * What is worn under the edge of something else goes with that edge. One responsibility: the bones of a jumper where it is in a pair of trousers, and of trousers where a coat ends over them.
 *
 * Each is held as the skin under it is, and evened by itself, so as somebody bent the one came through the other by a centimetre, and the line of a waistband was a row of teeth in two colours. **A waistband holds what is in it**: there both have the same
 * bones, and what goes through what is as it was when they stood.
 *
 * What it gives up is a shirt that comes out of its trousers. What would make it wrong is something that is worn loose under something tight.
 */
import type { MeshData } from '@driftengine/drft';
import { sheetOf } from './cut.ts';
import { nearestOn } from './holds.ts';
import { bonesOf, smooth } from './sew.ts';

/** So far beyond the edge it goes over to its own bones again, in metres, and so near to it the cloth is looked for: farther than it lets go over, or there is a step where the cloth is no longer found and it still had to go with it. */
const LETS_GO = 0.06;
const NEAR = 0.1;

/** `under` says how far under the edge a place is, in metres, and less than nought beyond it. Answers the same mesh where none of it is. */
export function tucked(
  inner: MeshData,
  outer: readonly MeshData[],
  under: (x: number, y: number, z: number) => number,
  armShare: (held: ReadonlyMap<number, number>) => number,
): MeshData {
  const own = sheetOf(inner, false);
  const over = outer.map((mesh) => nearestOn(sheetOf(mesh), NEAR));
  let isAny = false;
  const held = own.held.map((mine, v) => {
    const [x, y, z] = [own.positions[v * 3]!, own.positions[v * 3 + 1]!, own.positions[v * 3 + 2]!];
    /* Never an arm: a cuff that hangs beside a hip is below a waistband and is not in it. */
    const much = smooth((under(x, y, z) + LETS_GO) / LETS_GO) * (1 - smooth(armShare(mine) / 0.2));
    if (much === 0) return mine;
    const cloth = over.map((at) => at(x, y, z)).find((one) => one !== null)?.held;
    if (cloth === undefined) return mine;
    isAny = true;
    const out = new Map<number, number>();
    for (const [j, share] of mine) out.set(j, share * (1 - much));
    for (const [j, share] of cloth) out.set(j, (out.get(j) ?? 0) + share * much);
    return out;
  });
  if (!isAny) return inner;
  const { joints2: _, weights2: __, ...plain } = inner;
  return { ...plain, ...bonesOf(held) };
}
