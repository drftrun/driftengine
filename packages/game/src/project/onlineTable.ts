/**
 * How a game is played by several people over a network, described once.
 *
 * Whoever has the tag `player` in a scene is who plays. Online there is one of it for everybody who comes, so a game
 * that works for one needs a number here to work for more.
 */
import { choice, integer, tag, text, toggle } from './fields.ts';
import type { Kind } from './fields.ts';
import type { GameData } from './types.ts';

/** No room is larger than this: everybody's picture has everybody in it. */
export const MOST_PLAYERS = 16;

/** Everything that can be said about playing with others, as the fields of one kind. */
export const ONLINE: Kind = {
  type: 'online',
  label: 'Online',
  help: 'Playing with others over a network.',
  fields: [
    integer('players', 'Players', 1, 'The most in one room. 1 is a game for one.', {
      min: 1,
      max: MOST_PLAYERS,
    }),
    choice(
      'way',
      'Kept together by',
      {
        host: 'One player’s computer',
        together: 'Every computer, in step',
      },
      'host',
      'The first lets people come and go and hides a slow line. The second is for fights, boards and turns: everybody runs the same game, and all of them begin together.',
    ),
    tag(
      'starts',
      'They start at',
      'start',
      'Things with this tag are places to start and to come back to. Without any, it is beside where the player stands.',
    ),
    toggle('late', 'Can join later', true, 'Off closes the room once the game has begun.'),
    toggle('names', 'Names over heads', true, 'The others’ names, over them.'),
    toggle(
      'colors',
      'A colour for each',
      true,
      'What each of them wears, or their car, has a colour of its own. The first keeps the one it was given.',
    ),
    toggle(
      'quick',
      'Quick match',
      true,
      'Whoever has nobody to send a link to can look for somebody who is looking too.',
    ),
    toggle(
      'ranked',
      'Ranked',
      false,
      'For two who play in step: who wins goes up on a board of everybody. It counts on DriftEngine Studio, for those with an account.',
    ),
    integer(
      'weeks',
      'Weeks in a season',
      12,
      'After each, every rating goes half of the way back to the middle. 0 is one season without an end.',
      { min: 0, max: 52 },
    ),
    text(
      'floors',
      'Floors',
      '',
      'Ratings that are never lost again once somebody reached them, such as 1600 1800 2000. Everybody begins at 1500.',
    ),
    text(
      'relay',
      'Rooms are at',
      '',
      'The address of a server of your own that keeps the rooms. Empty uses DriftEngine’s.',
    ),
  ],
};

/** How a game is played online, filled in. Null where it is for one. */
export interface Online {
  readonly players: number;
  readonly way: 'host' | 'together';
  readonly starts: string;
  readonly late: boolean;
  readonly names: boolean;
  readonly colors: boolean;
  /** Variables there is one of for each player. */
  readonly each: readonly string[];
  readonly quick: boolean;
  readonly ranked: boolean;
  readonly weeks: number;
  /** From the lowest up. */
  readonly floors: readonly number[];
}

/** The floors somebody wrote, from the lowest up, and what was written there and is none. */
export function floorsOf(written: unknown): { readonly all: number[]; readonly wrong: string[] } {
  const words =
    typeof written === 'string' ? written.split(/[\s,;]+/).filter((one) => one !== '') : [];
  const good = (one: string): boolean => /^\d{3,4}$/.test(one);
  return {
    all: [...new Set(words.filter(good).map(Number))].sort((a, b) => a - b).slice(0, 20),
    wrong: words.filter((one) => !good(one)),
  };
}

/** What a game says about it, with the usual for whatever it leaves out, or null where it is for one. */
export function onlineOf(game: Pick<GameData, 'online'>): Online | null {
  const asked = game.online;
  const players = Math.min(MOST_PLAYERS, Math.trunc(Number(asked?.players ?? 1)));
  if (asked === undefined || !(players > 1)) return null;
  return {
    players,
    way: asked.way === 'together' ? 'together' : 'host',
    starts: asked.starts ?? 'start',
    late: asked.late !== false,
    names: asked.names !== false,
    colors: asked.colors !== false,
    each: asked.each ?? [],
    quick: asked.quick !== false,
    ranked: asked.ranked === true,
    weeks: Math.max(0, Math.min(52, Math.trunc(Number(asked.weeks ?? 12)) || 0)),
    floors: floorsOf(asked.floors).all,
  };
}
