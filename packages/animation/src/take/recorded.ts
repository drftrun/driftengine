/**
 * A recording as people who record have it, made fit to be put on somebody: without the picture it is begun with, and without what trembles in it.
 *
 * A camera loses a marker for a hundredth of a second and an elbow jumps by a degree, which is nothing until it is handed on: a leg that is nearly straight turns
 * a millimetre of its foot into three centimetres of its knee.
 */
import type { AnimationClip, JointTrack } from '@driftengine/drft';

/** How much farther something may come from the first picture to the next than from there to the third. */
const LEAPS = 6;
const FAR = 0.35;

/**
 * Without its first picture where that is the pose its skeleton was built in, arms out and at the middle of the room, which many are begun with so that whoever
 * works with them has it. Told by how far everything goes from there to the second.
 */
export function withoutBuilt(clip: AnimationClip): {
  readonly clip: AnimationClip;
  readonly isWithout: boolean;
} {
  let [first, second, count] = [0, 0, 0];
  let next = 0;
  for (const { path, times, values } of clip.tracks) {
    if (path !== 'rotation' || times.length < 4) continue;
    next = Math.max(next, times[1] as number);
    const apart = (a: number, b: number): number => {
      let dot = 0;
      for (let c = 0; c < 4; c += 1)
        dot += (values[a * 4 + c] as number) * (values[b * 4 + c] as number);
      return 2 * Math.acos(Math.min(1, Math.abs(dot)));
    };
    first += apart(0, 1);
    second += apart(1, 2);
    count += 1;
  }
  if (count === 0 || first / count < FAR / 6 || first < second * LEAPS)
    return { clip, isWithout: false };
  const tracks = clip.tracks.map((track): JointTrack => {
    const width = track.values.length / track.times.length;
    const from = track.times.findIndex((t) => t >= next - 1e-6);
    if (track.times.length < 2 || from < 1) return track;
    return {
      ...track,
      times: Float32Array.from(track.times.subarray(from), (t) => t - next),
      values: track.values.slice(from * width),
    };
  });
  return { clip: { ...clip, durationSec: clip.durationSec - next, tracks }, isWithout: true };
}

/**
 * The same without what is quicker than `hz` times a second there and back. Twelve leaves every step as it was; a blow that is over in a twentieth of a second wants
 * twenty. A track with fewer keys than that has nothing in it that trembles and stays as it is.
 */
export function calmed(clip: AnimationClip, hz = 12): AnimationClip {
  const sigma = 0.1325 / hz;
  const tracks = clip.tracks.map((track): JointTrack => {
    const { times, values, path } = track;
    const n = times.length;
    const each = n < 2 ? Infinity : ((times[n - 1] as number) - (times[0] as number)) / (n - 1);
    if (path === 'scale' || each > sigma * 2.2) return track;
    const width = values.length / n;
    const out = new Float32Array(values.length);
    const wide = Math.ceil((sigma * 3) / each);
    for (let k = 0; k < n; k += 1) {
      let all = 0;
      for (let i = Math.max(0, k - wide); i <= Math.min(n - 1, k + wide); i += 1) {
        /* As many before as after, or an end is drawn to where it goes. */
        if (2 * k - i < 0 || 2 * k - i >= n) continue;
        const w = Math.exp(
          -(((times[i] as number) - (times[k] as number)) ** 2) / (2 * sigma * sigma),
        );
        let way = 1;
        if (width === 4) {
          let dot = 0;
          for (let c = 0; c < 4; c += 1)
            dot += (values[i * 4 + c] as number) * (values[k * 4 + c] as number);
          way = dot < 0 ? -1 : 1;
        }
        for (let c = 0; c < width; c += 1)
          out[k * width + c] =
            (out[k * width + c] as number) + (values[i * width + c] as number) * w * way;
        all += w;
      }
      let long = all;
      if (width === 4) long = Math.hypot(...out.subarray(k * 4, k * 4 + 4));
      for (let c = 0; c < width; c += 1)
        out[k * width + c] = (out[k * width + c] as number) / (long || 1);
    }
    return { ...track, values: out };
  });
  return { ...clip, tracks };
}
