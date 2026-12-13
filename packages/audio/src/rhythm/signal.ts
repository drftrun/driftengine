/**
 * The arithmetic a rhythm analysis is made of: filters, the loudness of any stretch, and what is largest,
 * middling or a peak along a curve.
 *
 * Nothing here knows what a kick is. Double precision throughout, because a stretch's loudness is read as
 * the difference of two sums that run over the whole track.
 */
export const clamp = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, value));

export type Sections = readonly (readonly [number, number, number, number, number])[];

/** A fourth-order Butterworth low-pass as two second-order sections. */
export function lowPass(hz: number, rate: number): Sections {
  const turn = (2 * Math.PI * hz) / rate;
  const cos = Math.cos(turn);
  return [0.541196100146197, 1.306562964876377].map((q) => {
    const alpha = Math.sin(turn) / (2 * q);
    const a0 = 1 + alpha;
    const b0 = (1 - cos) / 2 / a0;
    return [b0, 2 * b0, b0, (-2 * cos) / a0, (1 - alpha) / a0] as const;
  });
}

export function through(filter: Sections, signal: Float64Array): Float64Array {
  let from = signal;
  for (const [b0, b1, b2, a1, a2] of filter) {
    const out = new Float64Array(from.length);
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = 0; i < from.length; i++) {
      const x = from[i] as number;
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      out[i] = y;
    }
    from = out;
  }
  return from;
}

/** There and back through a filter, which delays nothing. */
export function there(filter: Sections, signal: Float64Array): Float64Array {
  return through(filter, through(filter, signal).reverse()).reverse();
}

export interface Energy {
  readonly sums: Float64Array;
  readonly rate: number;
}

export function sumOfSquares(signal: Float64Array): Float64Array {
  const out = new Float64Array(signal.length + 1);
  for (let i = 0; i < signal.length; i++) {
    out[i + 1] = (out[i] as number) + (signal[i] as number) ** 2;
  }
  return out;
}

/** The root mean square of `count` samples from `from`, the part of them there is. */
export function levelAt(sums: Float64Array, from: number, count: number): number {
  const last = sums.length - 1;
  const energy =
    (sums[clamp(from + count, 0, last)] as number) - (sums[clamp(from, 0, last)] as number);
  return Math.sqrt(Math.max(0, energy) / count);
}

/** The root mean square of a band between two times. */
export function levelOf({ sums, rate }: Energy, from: number, to: number): number {
  const last = sums.length - 1;
  const first = clamp(Math.round(from * rate), 0, last);
  const end = clamp(Math.round(to * rate), first, last);
  const energy = (sums[end] as number) - (sums[first] as number);
  return Math.sqrt(Math.max(0, energy) / Math.max(1, Math.round((to - from) * rate)));
}

/** The largest within `size` about each value. */
export function slidingMax(values: Float64Array, size: number): Float64Array {
  const out = new Float64Array(values.length);
  const reach = size >> 1;
  /* The values that could still be the largest, falling. */
  const line = new Int32Array(values.length);
  let [first, end, next] = [0, 0, 0];
  for (let i = 0; i < values.length; i++) {
    for (; next < values.length && next <= i + reach; next++) {
      while (
        end > first &&
        (values[line[end - 1] as number] as number) <= (values[next] as number)
      ) {
        end--;
      }
      line[end++] = next;
    }
    while ((line[first] as number) < i - reach) first++;
    out[i] = values[line[first] as number] as number;
  }
  return out;
}

/** The median within `size` about each value: the window kept in order and stepped. */
export function slidingMedian(values: Float64Array, size: number): Float64Array {
  const out = new Float64Array(values.length);
  const reach = size >> 1;
  const line = new Float64Array(2 * reach + 2);
  let [count, first, next] = [0, 0, 0];
  const placeOf = (value: number): number => {
    let [low, high] = [0, count];
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((line[middle] as number) < value) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  for (let i = 0; i < values.length; i++) {
    for (; next < values.length && next <= i + reach; next++) {
      const place = placeOf(values[next] as number);
      line.copyWithin(place + 1, place, count);
      line[place] = values[next] as number;
      count++;
    }
    for (; first < i - reach; first++) {
      const place = placeOf(values[first] as number);
      line.copyWithin(place, place + 1, count);
      count--;
    }
    out[i] = line[count >> 1] as number;
  }
  return out;
}

/** The local peaks of `values`, the higher kept of any two within `apart`. */
export function peaksOf(values: Float64Array, apart: number): number[] {
  const peaks: number[] = [];
  for (let i = 1; i < values.length - 1; i++) {
    if (!((values[i] as number) > (values[i - 1] as number))) continue;
    let end = i;
    while (end + 1 < values.length && values[end + 1] === values[i]) end++;
    if (end + 1 < values.length && (values[end + 1] as number) < (values[i] as number)) {
      peaks.push((i + end) >> 1);
    }
    i = end;
  }
  const kept = new Uint8Array(peaks.length).fill(1);
  const heightOf = (which: number): number => values[peaks[which] as number] as number;
  const highestFirst = peaks.map((_, i) => i).sort((a, b) => heightOf(b) - heightOf(a) || a - b);
  for (const which of highestFirst) {
    if (kept[which] === 0) continue;
    const at = peaks[which] as number;
    for (let i = which - 1; i >= 0 && at - (peaks[i] as number) < apart; i--) kept[i] = 0;
    for (let i = which + 1; i < peaks.length && (peaks[i] as number) - at < apart; i++) kept[i] = 0;
  }
  return peaks.filter((_, i) => kept[i] === 1);
}
