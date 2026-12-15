/** What a thing is heard and seen to do, as its own components say: a sound or a burst by the name of the field it is in. */
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

type Place = readonly [number, number, number];
/** Whoever passes on what is asked for: a run, or whoever shows one and has something to add. */
type Told = Pick<Play, 'cue' | 'place'>;

/** A sound by what a field holds: one of the engine's, a file, or nothing. `volume` is what is usual for it. */
export function noise(
  play: Told,
  thing: Thing,
  type: string,
  name: string,
  volume: number,
  at: Place | null = play.place(thing),
): void {
  sounds(play, thing.text(type, name), volume * thing.number(type, 'loud'), at);
}

/** The same for a sound that was said by name, and is in no field of a thing. */
export function sounds(
  play: Pick<Play, 'cue'>,
  said: string,
  volume: number,
  at: Place | null,
): void {
  if (said === '' || said === 'none' || volume <= 0) return;
  const own = said.startsWith('assets/');
  play.cue({ kind: 'sound', file: own ? said : null, built: own ? '' : said, volume, at });
}

/** A burst of particles by what a field holds, in the colour the component gives its effects. */
export function burst(
  play: Told,
  thing: Thing,
  type: string,
  name: string,
  amount: number,
  at: Place = play.place(thing),
  shot?: { readonly way: Place; readonly hand: string },
): void {
  const look = thing.text(type, name);
  if (look === '' || look === 'none') return;
  play.cue({ kind: 'burst', look, amount, at, color: thing.text(type, 'effectColor'), ...shot });
}
