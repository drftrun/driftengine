/** Locks a test can work out by hand: straight ones, hanging down from a head at the middle of everything. */
import type { HairLocks } from './locks.ts';

/** `many` locks side by side, a hundredth of a metre between them, each `long` metres straight down and lying against a head behind it. */
export function hanging(many: number, long = 0.3, steps = 7): HairLocks {
  const line = new Float32Array(many * steps * 3);
  const out = new Float32Array(many * steps * 3);
  const wide = new Float32Array(many * 2);
  for (let k = 0; k < many; k += 1) {
    wide.set([0.01, 0.004], k * 2);
    for (let s = 0; s < steps; s += 1) {
      const o = (k * steps + s) * 3;
      line.set([k * 0.01, -(long * s) / (steps - 1), 0], o);
      out.set([0, 0, 1], o);
    }
  }
  return { steps, line, out, wide };
}
