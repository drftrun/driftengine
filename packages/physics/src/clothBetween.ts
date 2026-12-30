/**
 * What goes through a cloth between its points: a collider that is thinner than they are apart.
 *
 * Only the points are kept out of a collider, since a net has a third as many of them as triangles and a solver goes by how many it asks. Two that lie on a ball of radius `R`, `a` apart, have
 * the middle of the thread between them `sqrt(R² − a²/4)` from its centre, and three the middle of their triangle `sqrt(R² − a²/3)`: at a heel three centimetres wide in a net of six, nothing.
 * So a round collider is let push as though it were as much larger as that takes, `sqrt(r² + a²/3)`, and then no part of the net is in it.
 */
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/** How far apart the points of a net are: each to the nearest it is joined with, and of all of those the middle one. */
export function netEdge({ positions, distance }: SkinnedClothSetup): number {
  const nearest = new Float32Array(positions.length / 3).fill(Infinity);
  for (let k = 0; k < distance.rest.length; k += 1) {
    const rest = distance.rest[k] as number;
    for (const i of [distance.pairs[k * 2] as number, distance.pairs[k * 2 + 1] as number])
      if (rest > 0 && rest < (nearest[i] as number)) nearest[i] = rest;
  }
  const all = nearest.filter((one) => one < Infinity).sort();
  return all[all.length >> 1] ?? 0;
}

/** The radius that keeps the whole of a net with points so far apart out of a round one of this radius. */
export const roundOf = (radius: number, edge: number): number =>
  Math.sqrt(radius * radius + (edge * edge) / 3);

/** From how thin a collider is, as a share of how far the points are apart, half of it and more goes through. */
const THIN = 0.6;

/** Says once of a garment which of its colliders are too thin for its net, and what to do. */
export function sayGoesBetween(setup: SkinnedClothSetup): void {
  if (setup.parameters.keepsBetween === true) return;
  const edge = netEdge(setup);
  const thin = (setup.colliders ?? [])
    .map(({ radius, radius2 }, k) => ({
      k,
      radius: Math.min(radius ?? Infinity, radius2 ?? Infinity),
    }))
    .filter(({ radius }) => radius < edge * THIN);
  if (thin.length === 0) return;
  const cm = (metres: number): string => (metres * 100).toFixed(1);
  const { k, radius } = thin[0] as { k: number; radius: number };
  const more = thin.length === 1 ? '' : `, and so do ${thin.length - 1} more`;
  console.warn(
    `skinned cloth: collider ${k} is ${cm(radius)} cm round and the points of the cloth are ${cm(edge)} cm apart, so it comes through between them${more}. ` +
      `Say \`keepsBetween: true\` in \`parameters\`, which has it push as one of ${cm(roundOf(radius, edge))} cm, or make the net finer.`,
  );
}
