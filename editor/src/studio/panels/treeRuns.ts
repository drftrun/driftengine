/**
 * Which rows of the scene tree fold into one: a run of things alike, side by side under one parent.
 *
 * Twenty pines in a row read as one line saying twenty pines, which is what a person scanning the list wants; the
 * files are not touched, so it costs nothing to a game. What it gives up: alike things apart, a pine, a rock, a pine,
 * stay three rows, because gathering them would show them out of the order they are in, and the order is what a drag
 * in the tree changes. A real group (`groupEntities`) is the answer where they belong together.
 */

/** Fewer than this alike in a row are rows of their own: two of a kind do not make a list long. */
export const RUN_AT_LEAST = 3;

/** Siblings in order, with every run of `least` or more alike side by side gathered into one entry. */
export function runsIn(
  ids: readonly string[],
  alike: (a: string, b: string) => boolean,
  least = RUN_AT_LEAST,
): (string | string[])[] {
  const out: (string | string[])[] = [];
  let start = 0;
  for (let i = 1; i <= ids.length; i += 1) {
    if (i < ids.length && alike(ids[start] as string, ids[i] as string)) continue;
    const run = ids.slice(start, i);
    if (run.length >= least) out.push(run);
    else out.push(...run);
    start = i;
  }
  return out;
}
