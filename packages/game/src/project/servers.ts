/**
 * The servers a game's own code talks to, said by whoever made it.
 *
 * Components, rules and scripts reach no network, so this is about `code/` alone. A page that hosts games of strangers lets a
 * game reach what it says here and nothing else, and shows the list to whoever decides about it: that is why it is said in the
 * game and not found out from its code, which nobody can.
 */
import type { ComponentData } from './types.ts';

/** More than this is not a game that talks to a server: it is one that could talk to any. */
export const MOST_SERVERS = 8;

const NAMED =
  /^(https|wss):\/\/((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9])(:\d{2,5})?$/;

export interface Servers {
  /** Each as an origin, `https://scores.example`, once. */
  readonly all: readonly string[];
  /** What was written there and is none. */
  readonly wrong: readonly string[];
}

/** Those a game says in its settings. */
export function serversOf(settings: Readonly<ComponentData>): Servers {
  const said = settings['servers'];
  const words = typeof said === 'string' ? said.split(/[\s,;]+/).filter((one) => one !== '') : [];
  const all = new Set<string>();
  const wrong: string[] = [];
  for (const word of words) {
    const origin = word.toLowerCase().replace(/^([a-z]+:\/\/[^/]+)\/.*$/, '$1');
    if (NAMED.test(origin) && all.size < MOST_SERVERS) all.add(origin);
    else wrong.push(word);
  }
  return { all: [...all], wrong };
}
