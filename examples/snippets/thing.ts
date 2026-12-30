/**
 * A thing with parts that move, asked for by the names its file has for them.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about models by steps.
 */
import type { MeshHandle, RendererApi } from '@driftengine/core';
import { Thing } from '@driftengine/assets';
import type { DrftNode } from '@driftengine/drft';

declare const nodes: readonly DrftNode[];
declare const meshes: readonly MeshHandle[];

// #region thing
/** `nodes` are the file's own, as `readDrft` and `DrftLoader` hand them over. */
const chest = new Thing(nodes);

/** The lid goes as far as its hinge lets it, and answers how far that was. */
export const open = (degrees: number) => chest.set('lid', degrees);

/** Where somebody's hand goes to lift it, wherever the lid is by now: a matrix. */
export const handle = () => chest.spot('handle');

/** Each part where it is: none of this makes anything new. */
export function draw(renderer: RendererApi): void {
  meshes.forEach((mesh, i) => renderer.drawMesh(mesh, chest.matrixOf(i)));
}
// #endregion
