/**
 * How far somebody is in a game, told to the page that holds it. One responsibility: that one message.
 *
 * Whoever makes a game wants to know where people stop, and only the game knows where they are. A site that shows a game in a frame hears `reached('The hall')` and can say how many got to the hall; anywhere else nobody
 * listens and nothing happens, so it may stay in a game that is also sold elsewhere.
 *
 * **Nothing about who plays is in it, and nothing they wrote ought to be**: a place in the game and a share of it. What it gives up is everything finer than a place. What would make it wrong is a game that calls it every frame,
 * and the same place twice in a row is said once.
 */

/** Longer than this a name is cut, in letters. */
const LONGEST = 60;
let last = '';

/**
 * Say that somebody got to `where`: a chapter, a level, a boss, the end, by the name you want to read later. `share` is how much of the game that is, 0 to 1, where there is such a thing.
 *
 * `tell` is who hears it: the page round the game unless said.
 */
export function reached(
  where: string,
  share?: number,
  tell: ((message: Readonly<Record<string, unknown>>) => void) | null = pageRound(),
): void {
  const name = where.trim().slice(0, LONGEST);
  if (tell === null || name === '') return;
  const much =
    share === undefined || Number.isNaN(share) ? {} : { share: Math.max(0, Math.min(1, share)) };
  const all = JSON.stringify([name, much]);
  if (all === last) return;
  last = all;
  tell({ driftgame: true, reached: { where: name, ...much } });
}

/** The page that shows this one in a frame, or null for a game that is a page of its own or no page at all. */
function pageRound(): ((message: Readonly<Record<string, unknown>>) => void) | null {
  // platform: browser default — `tell` is the seam, and a host with no page round a game hands in its own or none
  const page = typeof window === 'undefined' ? null : window;
  if (page === null || page.parent === page) return null;
  const round = page.parent;
  return (message) => round.postMessage(message, '*');
}
