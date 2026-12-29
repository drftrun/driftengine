/**
 * The moments a clip is told at again, and how much there is of something at each: of a hand that rests or is fixed from one second to another, and of the mending of a clip
 * whose ends are to stay as they were. All of it comes and goes smoothly, so that nothing it is asked of can jump.
 */

/** So many pictures a second of a clip with its first and its last among them: when each is, and the same as a track is told them. */
export interface Moments {
  readonly seconds: Float64Array;
  /** The last is never after the clip's end, though most lengths of time have no number of single precision: asked for its end, a clip would answer with a hair of the picture before. */
  readonly times: Float32Array;
}
export function momentsOf(durationSec: number, rate: number): Moments {
  const count = Math.max(2, Math.ceil(durationSec * rate - 1e-4) + 1);
  const seconds = Float64Array.from({ length: count }, (_, f) =>
    f === count - 1 ? durationSec : f / rate,
  );
  const times = Float32Array.from(seconds);
  const bits = new Int32Array(times.buffer);
  if ((times[count - 1] as number) > durationSec) bits[count - 1] = (bits[count - 1] as number) - 1;
  return { seconds, times };
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const share = (t: number): number => Math.max(0, Math.min(1, t));

/**
 * All of it while it lasts, and none a tenth of a second before and after. `BodyTouch` lets go slower, since it has the hand of a running game to bring there;
 * here the clip brings it, and a hand that is lifted is not held down.
 */
const COMES = 0.1;
export const duringAt = (from: number, to: number, seconds: number): number =>
  smooth(share(Math.min((seconds - from) / COMES, (to - seconds) / COMES) + 1));

/** None at the first and at the last moment of a clip and all of it from `ends` seconds away from both, or all of it all along where that is nought. */
export const withinEnds = (seconds: number, durationSec: number, ends: number): number =>
  ends > 0 ? smooth(share(Math.min(seconds, durationSec - seconds) / ends)) : 1;
