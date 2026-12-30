/**
 * A game that dresses its own meshes, given a `.drft` where it read a `.glb`.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about moving to the engine's tools.
 */
import { readModel } from '@driftengine/assets';

// #region read
const url = '/models/hall.drft'; // it was hall.glb
const bytes = await (await fetch(url)).arrayBuffer();
const { meshes, materials } = await readModel({ name: url, bytes: new Uint8Array(bytes) });
// #endregion
export { materials, meshes };
