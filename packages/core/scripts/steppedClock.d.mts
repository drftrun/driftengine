/** A page's clock that goes on when it is told to: see `steppedClock.mjs`. */
export function steppedClockScript(options?: {
  readonly startWhen?: string;
  readonly seed?: number;
  /** An expression asked once before anything of the page has run: where it is true the clock stands at nought from there on. */
  readonly standsFrom?: string;
}): string;
