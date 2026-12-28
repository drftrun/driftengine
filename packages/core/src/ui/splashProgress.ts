/**
 * Several things that are waited for, shown as one bar that fills once from its start to its end.
 *
 * A load is files, and then models made of them, and then a first frame, and a bar that fills for each and goes back to
 * nothing between is three bars. Each is given its share here, as large as it is long, and says how far along it is by itself,
 * one after another or at once. **The bar never goes back**: something that turns out to be more than was thought makes it
 * wait and not shrink.
 */
import { saySplash } from './splash.ts';
import type { SplashSays } from './splashPlate.ts';

/**
 * One bar for a load of several parts: `new SplashProgress({ files: 8, models: 3 })`, and then `set('files', 0.5, 'Loading')` as
 * each goes on. It fills the engine's badge once, from its start to its end, and never goes back.
 */
export class SplashProgress<Phase extends string> {
  private readonly at = new Map<Phase, number>();
  private readonly whole: number;
  private furthest = 0;

  /**
   * `shares` is how long each takes beside the others, in whatever they are all measured in: `{ files: 8, models: 3, start: 1 }`
   * is two thirds of the bar for the files. `say` is where it is written, the engine's badge unless told otherwise.
   */
  constructor(
    private readonly shares: Readonly<Record<Phase, number>>,
    private readonly say: (says: SplashSays) => unknown = saySplash,
  ) {
    let whole = 0;
    for (const phase in shares) whole += this.shareOf(phase);
    this.whole = whole;
  }

  private shareOf(phase: Phase): number {
    const share = this.shares[phase];
    return Number.isFinite(share) ? Math.max(0, share) : 0;
  }

  /** How much of everything is done, 0 to 1. */
  get done(): number {
    return this.furthest;
  }

  /** `done`, 0 to 1, of one of them is behind us; `words` under the bar where they are other words now. */
  set(phase: Phase, done: number, words?: string): void {
    this.at.set(phase, Number.isFinite(done) ? Math.min(1, Math.max(0, done)) : 0);
    let sum = 0;
    for (const [one, part] of this.at) sum += part * this.shareOf(one);
    if (this.whole > 0) this.furthest = Math.max(this.furthest, Math.min(1, sum / this.whole));
    this.say({ done: this.furthest, ...(words === undefined ? {} : { words }) });
  }
}
