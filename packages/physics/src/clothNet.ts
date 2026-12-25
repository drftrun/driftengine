/**
 * A garment of any shape out of its triangles and what it is made of: a sweater with its sleeves, a shirt, trousers. What `clothSheet` is for a skirt.
 *
 * **It goes with whoever wears it and is loose on them.** What holds it is where it is held, as at a neck and over the shoulders; everywhere else each point
 * may be so far from where the skeleton has it. So it hangs, swings and folds, and is still on them after a
 * somersault.
 *
 * A net of triangles says nothing of warp and weft, so it is stiff along every thread of it and gives a little aslant, which is taken to be the longest
 * side of each triangle. Bent it is held by the far corners of any two that meet. What it gives up is a cloth that stretches one way and not the
 * other, such as a rib.
 */
import { alongCloth } from './clothApart.ts';
import { ASLANT, OFF, PLAY, checkMaterial, faced, runsAt } from './clothSheet.ts';
import type { ClothMaterial, ClothSheet } from './clothSheet.ts';
import { lengthOf } from './lengthOf.ts';

/** Where it lies on whoever wears it as they were modelled, its triangles facing out. */
export interface ClothMesh {
  readonly positions: Float32Array;
  readonly triangles: Uint32Array;
}
/** How it is worn. */
export interface ClothNetWorn {
  /** Which of its points go with the skeleton and are not loose at all: its neck, and what lies on the shoulders. At least one. */
  readonly isHeld: (point: number) => boolean;
  /** How far any point of it may be from where the skeleton has it, in metres: 0.1 unless said. Less of it beside what holds it. */
  readonly loose?: number;
  /**
   * How much nearer to the body than it was made a point may come, in metres: how far off them it was made, less the cloth. Where nothing is said it is
   * kept out by its colliders alone, which is right for a limb. **Say it for a trunk, which no capsule is the shape of**, and not less than there is: a
   * sleeve that may not give way to the arm in it is pressed through the ribs beside it.
   */
  readonly ease?: (point: number) => number | undefined;
}

const LOOSE = 0.1;
/** It may stray by so much of how far it is along the cloth from what holds it. */
const STRAYS = 0.6;
/** A ball so large is all but flat where one point of it is. */
const BALL = 0.6;
/** What a thread gives before it is one that holds. */
const GIVES = 1.02;

/** All that a solver wants of a garment but the body it is on, as `clothSheet` gives it for a sheet. */
export function clothNet(
  { positions, triangles }: ClothMesh,
  material: ClothMaterial,
  { isHeld, loose = LOOSE, ease }: ClothNetWorn,
): ClothSheet {
  const count = positions.length / 3;
  checkMaterial(material, 'cloth net');
  if (triangles.length === 0 || triangles.length % 3 !== 0)
    throw new Error(`cloth net: ${triangles.length} indices are not triangles`);
  const held = Array.from({ length: count }, (_, i) => isHeld(i));
  if (!held.includes(true))
    throw new Error('cloth net: nothing holds it, and it would fall off whoever wears it');

  const far = (a: number, b: number): number =>
    lengthOf(
      (positions[a * 3] as number) - (positions[b * 3] as number),
      (positions[a * 3 + 1] as number) - (positions[b * 3 + 1] as number),
      (positions[a * 3 + 2] as number) - (positions[b * 3 + 2] as number),
    );
  /* Every edge once, with the far corners of what meets there, and whether it is the longest side of all of those. */
  const edges = new Map<number, { a: number; b: number; corners: number[]; isAslant: boolean }>();
  for (let t = 0; t < triangles.length; t += 3) {
    const three = [triangles[t], triangles[t + 1], triangles[t + 2]] as [number, number, number];
    const long = three.map((p, k) => far(p, three[(k + 1) % 3] as number));
    three.forEach((p, k) => {
      const q = three[(k + 1) % 3] as number;
      const [a, b] = p < q ? [p, q] : [q, p];
      const edge = edges.get(a * count + b) ?? { a, b, corners: [], isAslant: true };
      edge.corners.push(three[(k + 2) % 3] as number);
      edge.isAslant &&=
        (long[k] as number) > ((long[(k + 1) % 3] as number) + (long[(k + 2) % 3] as number)) * 0.6;
      edges.set(a * count + b, edge);
    });
  }
  const pairs: number[] = [];
  const rest: number[] = [];
  const compliance: number[] = [];
  const tie = (a: number, b: number, give: number): void => {
    pairs.push(a, b);
    rest.push(far(a, b));
    compliance.push(give);
  };
  const bends = 1 / material.stiffness;
  for (const { a, b, isAslant } of edges.values()) tie(a, b, isAslant ? ASLANT * bends : 0);
  const threads = { pairs: Uint32Array.from(pairs), rest: Float32Array.from(rest) };
  for (const { corners } of edges.values())
    if (corners.length === 2 && corners[0] !== corners[1])
      tie(corners[0] as number, corners[1] as number, bends);

  const { normals, share } = faced(positions, triangles);
  const from = new Int32Array(count);
  const along = alongCloth(count, threads.pairs, threads.rest, (i) => held[i] as boolean, from);
  const hangs = Array.from({ length: count }, (_, i) => i).filter(
    (i) => !held[i] && (along[i] as number) < Infinity,
  );
  const maxDistance = Float32Array.from(along, (long, i) =>
    held[i] ? 0 : Math.min(loose, PLAY + STRAYS * long),
  );
  const backstop = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const far = held[i] ? undefined : ease?.(i);
    if (far !== undefined) backstop.set([far, BALL], i * 2);
  }
  return {
    positions,
    normals,
    triangles,
    inverseMass: Float32Array.from(share, (area, i) =>
      held[i] ? 0 : 1 / (material.weight * Math.max(area, 1e-6)),
    ),
    distance: {
      pairs: Uint32Array.from(pairs),
      rest: Float32Array.from(rest),
      compliance: Float32Array.from(compliance),
    },
    tethers: {
      particles: Uint32Array.from(hangs),
      anchors: Uint32Array.from(hangs, (i) => from[i] as number),
      lengths: Float32Array.from(hangs, (i) => (along[i] as number) * GIVES),
    },
    limits: {
      maxDistance,
      ...(ease === undefined ? {} : { backstop }),
      thickness: new Float32Array(count).fill(OFF + material.thickness),
    },
    parameters: runsAt(material),
  };
}
