/**
 * What a published game's players are sent of what its maker wrote: the same, without the comments.
 *
 * A comment is a note from its maker to themselves, and a player who opens the page's sources should not read it: the plan
 * for the next level, the name of whoever was asked, why a door is where it is. The code goes through the compiler with its
 * comments taken out (`bundleCode`'s `forPlayers`); this does the same for DriftScript, which players are sent as text and
 * their own player compiles.
 *
 * Each comment becomes as many spaces, and its line breaks stay, so a line and a column the compiler names are where they
 * were in what its maker wrote. What it gives up is a smaller file: the spaces travel. What would change it is a player
 * that reported places in a map, as the code does.
 */
import { tokenize } from 'driftscript/compiler';

/** One script without its comments, every letter of everything else where it was. */
export function scriptWithoutComments(source: string): string {
  const { tokens } = tokenize(source);
  let out = '';
  let at = 0;
  for (const token of tokens) {
    if (token.kind !== 'comment') continue;
    out +=
      source.slice(at, token.start) + source.slice(token.start, token.end).replace(/[^\n]/g, ' ');
    at = token.end;
  }
  return out + source.slice(at);
}

/** A game's scripts, as its players are sent them. */
export const scriptsForPlayers = (
  scripts: Readonly<Record<string, string>>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(scripts).map(([path, source]) => [path, scriptWithoutComments(source)]),
  );
