import type { LowEnd } from './lowEnd.ts';

/**
 * Where something starts in the low end: how far each short spectrum is from what the two before it
 * predict (Bello, Duxbury, Davies and Sandler, 2004).
 *
 * A bin that goes on sounding keeps its level and turns its phase by as much as it did last time, so a
 * held note is predicted well however loud it is, and what is not predicted is what is new.
 */
/** Frames of 46 ms, long enough to tell an 808 from a kick by its phase, every 6 ms. */
const FRAME_SEC = 0.0464;
const HOP_SEC = 0.0058;
const BINS_HZ = [43, 172] as const;

export interface OnsetCurve {
  /** How far each frame is from what the two before it predict, in the bins that grew. */
  readonly values: Float64Array;
  /** That against everything sounding in those bins. */
  readonly share: Float64Array;
  readonly perSecond: number;
  /** The middle of frame `i`, in seconds. */
  readonly timeOf: (frame: number) => number;
}

export function onsetCurveOf({ samples, rate }: LowEnd): OnsetCurve {
  const size = Math.round(FRAME_SEC * rate);
  const hop = Math.max(1, Math.round(HOP_SEC * rate));
  const first = Math.max(1, Math.round((BINS_HZ[0] * size) / rate));
  const bins = Math.round((BINS_HZ[1] * size) / rate) - first + 1;
  const cosine = new Float64Array(bins * size);
  const sine = new Float64Array(bins * size);
  for (let k = 0; k < bins; k++) {
    for (let i = 0; i < size; i++) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
      const turn = (2 * Math.PI * (first + k) * i) / size;
      cosine[k * size + i] = window * Math.cos(turn);
      sine[k * size + i] = -window * Math.sin(turn);
    }
  }
  /* Led by a frame of silence, so a track that opens on a kick has its attack seen like any other. */
  const frames = Math.max(0, Math.floor(samples.length / hop));
  const values = new Float64Array(frames);
  const share = new Float64Array(frames);
  const level = new Float64Array(bins);
  const phase = new Float64Array(bins);
  const before = new Float64Array(bins);
  for (let frame = 0; frame < frames; frame++) {
    const start = frame * hop - size;
    const from = Math.max(0, -start);
    const to = Math.min(size, samples.length - start);
    let apart = 0;
    let sounding = 0;
    for (let k = 0; k < bins; k++) {
      let re = 0;
      let im = 0;
      for (let i = from, at = k * size + from; i < to; i++, at++) {
        const value = samples[start + i] as number;
        re += value * (cosine[at] as number);
        im += value * (sine[at] as number);
      }
      const now = Math.sqrt(re * re + im * im);
      const last = level[k] as number;
      sounding += now;
      /* Only a bin that grew: a note ending is not an onset. */
      if (frame >= 2 && now >= last) {
        const expected = 2 * (phase[k] as number) - (before[k] as number);
        const x = re - last * Math.cos(expected);
        const y = im - last * Math.sin(expected);
        apart += Math.sqrt(x * x + y * y);
      }
      before[k] = phase[k] as number;
      phase[k] = Math.atan2(im, re);
      level[k] = now;
    }
    values[frame] = apart;
    share[frame] = sounding > 0 ? apart / sounding : 0;
  }
  return {
    values,
    share,
    perSecond: rate / hop,
    timeOf: (frame) => (frame * hop - size / 2) / rate,
  };
}
