/**
 * Baked light at a mesh's corners, for a game that keeps it there and not on a page: what `driftengine light` writes for a mesh that is told
 * `"layout": "corners"`. One responsibility: the name it has among a file's own data, and reading it.
 *
 * It is no part of the mesh and the engine draws nothing of it: a game multiplies it into its colours or hands it to a surface of its own. What
 * it gives up is everything smaller than a face, as light between two corners is drawn out straight.
 */
import type { DrftData } from './drftData.ts';

const NAME = 'light at corners';

/** What the light of a mesh is called among the data of its file. A mesh that stands in several places has one for each. */
export const cornerLightName = (mesh: number, copy = 0): string => `${NAME} ${mesh} ${copy}`;

/** Whether a block of a file's data is one of these. */
export const isCornerLight = ({ name }: Pick<DrftData, 'name'>): boolean =>
  name.startsWith(`${NAME} `);

/**
 * Three numbers a point of a mesh, in the order of its points: red, green and blue of what falls on it over pi, linear, by the way the mesh
 * faces there. Null for a mesh whose light is not at its corners.
 */
export function cornerLightOf(
  { data }: { readonly data: readonly DrftData[] },
  mesh: number,
  copy = 0,
): Float32Array | null {
  const name = cornerLightName(mesh, copy);
  const found = data.find((block) => block.name === name)?.values;
  return found instanceof Float32Array ? found : null;
}
