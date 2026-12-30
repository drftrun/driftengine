/** A page's clock that goes on when it is told to: see `steppedClock.mjs`. */
export function steppedClockScript(options?: {
  readonly startWhen?: string;
  readonly seed?: number;
}): string;
