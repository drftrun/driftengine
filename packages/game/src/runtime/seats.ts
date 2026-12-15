/**
 * Who plays: one seat for each person, with what they press, where they look and what is theirs.
 *
 * **A game for one has no seats**, and everything reads the one `InputFrame` there is. A game for several has a copy of
 * the player for each, and a thing answers to whoever sits in its seat: `play.inputOf(thing)`. A person at another
 * computer and one at this one are the same to a rule.
 */
import type { EntityData, PrefabData, SceneData, VariableValue } from '../project/types.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import type { Thing } from './thing.ts';

/** Somebody who plays. */
export interface Seat {
  /** Their number in the room, which nobody else has while they are in it. */
  readonly id: number;
  name: string;
  input: InputFrame;
  /** Which way they look, in radians: over the ground and up. Their own computer knows, and says. */
  yaw: number;
  pitch: number;
  /** What they are in the game: the copy of the player that is theirs. */
  thing: Thing | null;
  /** The variables there is one of for each player. */
  readonly own: Map<string, VariableValue>;
  /** What the screen offers them while they are near something: "Press E". */
  hint: string;
  /** What they wear, or their car: the same at every computer. */
  color: string;
}

/** A place for somebody who plays, with nothing pressed yet and nobody to be. */
export const seatFor = (id: number, name: string): Seat => ({
  id,
  name,
  input: NO_INPUT,
  yaw: 0,
  pitch: 0,
  thing: null,
  own: new Map(),
  hint: '',
  color: '',
});

/** Told apart from far away and against anything: the first is whoever was placed in the scene, as they were made. */
const COLORS = [
  '#f2f0e9',
  '#2f7fe0',
  '#e5384b',
  '#35b56a',
  '#f5a524',
  '#9a5cf0',
  '#ff7ab8',
  '#1fb9c4',
  '#c3d132',
  '#7a4a2a',
  '#ff7a2e',
  '#23262e',
  '#9fb4d9',
  '#6b1f3a',
  '#0f6b52',
] as const;

/** The colour of somebody by their number in the room. `own` is what the scene gives whoever is first. */
export const colorOf = (id: number, own: string): string =>
  id <= 1 && own !== '' ? own : (COLORS[(Math.max(2, id) - 2) % COLORS.length] as string);

/**
 * Who moves what in a run. `alone` and `together` move all of it: the second is one of several computers that play the
 * same inputs. A `host` moves all but what the others play, and a `guest` only what is played there.
 */
export type Role = 'alone' | 'together' | 'host' | 'guest';

/** The id of the player's copy in somebody's seat, and of what came with it: `player@2`, `player@2/torch`. */
export const copyId = (root: string, seat: number): string => `${root}@${seat}`;

/** The prefab that every player is a copy of, under an id no file can have. */
export const PLAYER = '(player)';

/**
 * Take the player out of a scene, with everything that hangs from it, as something to make copies of. Null where the scene
 * has none, as in a game that is only watched.
 */
export function mouldOf(
  scene: SceneData,
): { readonly prefab: PrefabData; readonly rest: Record<string, EntityData> } | null {
  const found = Object.entries(scene.entities).find(
    ([, one]) => one.tags?.includes('player') === true,
  );
  if (found === undefined) return null;
  const [root, top] = found;
  const taken = new Set([root]);
  /* A thing may be listed before what it hangs from, so it is looked through until nothing more is found. */
  for (let before = 0; before !== taken.size;) {
    before = taken.size;
    for (const [id, one] of Object.entries(scene.entities))
      if (one.parent !== undefined && taken.has(one.parent)) taken.add(id);
  }
  const { parent: _, ...whole } = top;
  const of = (keep: boolean): Record<string, EntityData> =>
    Object.fromEntries(Object.entries(scene.entities).filter(([id]) => taken.has(id) === keep));
  return {
    prefab: { name: top.name, root, entities: { ...of(true), [root]: whole } },
    rest: of(false),
  };
}

/** The variables that are a player's own without being told: what their health, their shots and their car show. */
export function ownVariables(mould: PrefabData | undefined): string[] {
  const names = Object.values(mould?.entities ?? {}).flatMap((one) => [
    one.components?.['health']?.['shown'],
    one.components?.['launcher']?.['uses'],
    one.components?.['vehicle']?.['shows'],
    one.components?.['vehicle']?.['boostShows'],
  ]);
  return names.filter((one): one is string => typeof one === 'string' && one !== '');
}
