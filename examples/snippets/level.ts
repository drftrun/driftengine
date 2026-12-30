/**
 * A level out of one file: what is seen, what is stood on, where one starts and where somebody can walk.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about a level in one file.
 */
import { BODY_STATIC, PhysicsWorld } from '@driftengine/core';
import type { CharacterController, RendererApi } from '@driftengine/core';
import { DrftLoader, levelSolids, placesOf, solidsIn } from '@driftengine/assets';
import type { LevelPlace, LevelSolids } from '@driftengine/assets';
import { readDrft } from '@driftengine/drft';
import { NavMeshQuery } from '@driftengine/nav';

// #region level
export interface OpenLevel {
  readonly seen: DrftLoader;
  readonly solids: LevelSolids;
  readonly places: ReadonlyMap<string, LevelPlace>;
  readonly ways: NavMeshQuery | null;
}

/** One file, read once: drawn from it, stood on out of it, and the places in it by their names. */
export async function openLevel(renderer: RendererApi, world: PhysicsWorld, url: string) {
  const bytes = await (await fetch(url)).arrayBuffer();
  const file = readDrft(bytes);
  const solids = solidsIn(file.data) ?? levelSolids(file);
  world.addBody({ type: BODY_STATIC, shape: solids.shape });
  const seen = new DrftLoader(renderer, {});
  await seen.consume(new Response(bytes), { fit: 'none' });
  const places = new Map(placesOf(file).map((place) => [place.name, place]));
  const ways = file.navigation === null ? null : new NavMeshQuery(file.navigation);
  return { seen, solids, places, ways } satisfies OpenLevel;
}
// #endregion

// #region start
/** Somebody put where the level says that one starts, looking the way it says. */
export function begin({ places }: OpenLevel, player: CharacterController): number {
  const start = places.get('start');
  if (start === undefined) throw new Error('this level has no place called "start"');
  player.teleport(start.at[0], start.at[1] + player.halfHeight + player.radius, start.at[2]);
  return start.yaw;
}
// #endregion

// #region surface
/** What a foot has come down on, for the sound of it: the triangle that a ray met says which part it is of. */
export function underfoot({ solids }: OpenLevel, triangle: number): string {
  const part = solids.at(triangle);
  return part?.substance ?? part?.material ?? 'stone';
}
// #endregion
