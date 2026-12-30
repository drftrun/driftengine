/** A take played by how far somebody has come, and not by the clock. */
import type { TakeNotes } from './takeClip.ts';

/** How far somebody has come at a second of a take that goes round as often as it has to. */
export function metresAt(
  { travelled, rate, seconds, metres, loops }: TakeNotes,
  at: number,
): number {
  const rounds = loops ? Math.floor(at / seconds) : 0;
  const f = Math.min(Math.max((at - rounds * seconds) * rate, 0), travelled.length - 1);
  const k = Math.min(Math.floor(f), travelled.length - 2);
  const [a, b] = [travelled[k] as number, travelled[k + 1] as number];
  return rounds * metres + a + (b - a) * (f - k);
}

/**
 * The second of a take at which somebody has come so far: what a walk is played at so that no foot slides, whatever they walk at. One that
 * goes nowhere has none, and is played by the clock.
 */
export function secondsAt(
  { travelled, rate, seconds, metres, loops }: TakeNotes,
  far: number,
): number {
  if (metres < 1e-4) return 0;
  const rounds = loops ? Math.floor(far / metres) : 0;
  const left = Math.min(Math.max(far - rounds * metres, 0), metres);
  let [low, high] = [0, travelled.length - 1];
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if ((travelled[mid] as number) <= left) low = mid;
    else high = mid;
  }
  const [a, b] = [travelled[low] as number, travelled[high] as number];
  return rounds * seconds + (low + (b > a ? (left - a) / (b - a) : 0)) / rate;
}
