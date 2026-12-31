/**
 * All the files of a game, some at a time, with how much of them is here and whether anything still comes.
 *
 * **What is here stays here.** Where a line is gone for good the files that did not come are asked for again once whoever
 * waits says so, and none of the others: a game of a hundred and fifty megabytes that began again from nothing each time
 * would never be had on a train.
 */
import type { Held } from './held.ts';

/** At once: more of them do not come sooner over one line. */
const AT_ONCE = 6;
/** Nothing came for so long, in milliseconds: it is said. */
const QUIET = 10_000;
/** How often that is asked, and at most how often it is said how much is here. */
const LOOKS = 1000;
const SAYS = 100;

export class Fetching {
  /** `asks` is told where files did not come, and answers when they are to be asked for again. */
  constructor(
    private readonly held: Pick<Held, 'load'>,
    private readonly asks: (why: unknown) => Promise<void>,
  ) {}

  /** Every one of them, each with how large it is. `says` hears how many bytes are here, and whether nothing came for a while. */
  async all(
    files: readonly (readonly [path: string, size: number])[],
    says: (have: number, isQuiet: boolean) => void = () => undefined,
  ): Promise<void> {
    const here = new Map<string, number>();
    let have = 0;
    let [last, said] = [Date.now(), 0];
    const has = (path: string, bytes: number): void => {
      const was = here.get(path) ?? 0;
      if (bytes === was) return;
      if (bytes > was) last = Date.now();
      here.set(path, bytes);
      have += bytes - was;
      if (last - said < SAYS) return;
      said = last;
      says(have, false);
    };
    let left = [...files];
    while (left.length > 0) {
      const queue = left;
      left = [];
      let wrong: unknown = null;
      last = Date.now();
      const looking = setInterval(() => {
        if (Date.now() - last > QUIET) says(have, true);
      }, LOOKS);
      await Promise.all(
        Array.from({ length: AT_ONCE }, async () => {
          for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
            const [path, size] = next;
            try {
              /* No more than it is said to be, or the last of it would wait at the end of the bar. */
              await this.held.load(path, (bytes) => has(path, Math.min(bytes, size)));
              has(path, size);
            } catch (error) {
              wrong ??= error;
              left.push(next, ...queue.splice(0));
            }
          }
        }),
      );
      clearInterval(looking);
      says(have, false);
      if (left.length > 0) await this.asks(wrong);
    }
  }
}
