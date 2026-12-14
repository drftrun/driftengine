/** Who is fighting whom, for whoever has to look at both: the camera, and the match itself. */
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Fighter } from './fighter.ts';

export const knownFighter = (thing: Thing): Fighter | undefined =>
  thing.memory.get('fighter') as Fighter | undefined;

/** The two a scene is about: the ones its match names, or the player and whoever they face, or the first two. */
export function pairOf(play: Play): readonly [Thing, Thing] | null {
  const all = play.having('fighter').filter((one) => one.shown);
  const [match] = play.having('match');
  const named = (field: string): Thing | undefined => {
    const id = match?.text('match', field) ?? '';
    return id === '' ? undefined : play.find(id, match);
  };
  const first =
    named('first') ?? all.find((one) => one.text('fighter', 'control') === 'player') ?? all[0];
  if (first === undefined) return null;
  const second =
    named('second') ?? knownFighter(first)?.foe?.thing ?? all.find((one) => one !== first);
  return second === undefined ? null : [first, second];
}
