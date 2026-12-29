/**
 * A few numbers led through a few moments, that never go past what they were told: what is the same at two of them stands still between those, which a hand that holds and a foot that
 * is down have to.
 *
 * It is a cubic through every key, as fast there as the harmonic mean of how fast it comes and goes, and still where it turns round. What it gives up is roundness at the ends, where it begins and
 * ends from rest.
 */

/** Keys one after the other in one list, each a moment and then its values. */
export type Path = Float64Array;

/** Make a path of keys, each a moment and its values, all of them as many. Moments go up. */
export function pathOf(keys: readonly (readonly number[])[]): Path {
  return Float64Array.from(keys.flat());
}

/** What a path of `n` values has at a moment, into `out`: before its first key and after its last as those are. */
export function alongPath(path: Path, n: number, t: number, out: Float64Array): void {
  const row = n + 1;
  const last = path.length / row - 1;
  let i = 0;
  while (i < last - 1 && t > (path[(i + 1) * row] as number)) i += 1;
  const a = i * row;
  const b = a + row;
  const long = Math.max(1e-9, (path[b] as number) - (path[a] as number));
  const s = Math.max(0, Math.min(1, (t - (path[a] as number)) / long));
  const s2 = s * s;
  const s3 = s2 * s;
  for (let c = 1; c <= n; c += 1)
    out[c - 1] =
      (path[a + c] as number) * (2 * s3 - 3 * s2 + 1) +
      through(path, row, last, i, c) * long * (s3 - 2 * s2 + s) +
      (path[b + c] as number) * (3 * s2 - 2 * s3) +
      through(path, row, last, i + 1, c) * long * (s3 - s2);
}

/** How fast it goes through a key. */
function through(path: Path, row: number, last: number, i: number, c: number): number {
  if (i === 0 || i === last) return 0;
  const k = i * row;
  const before = Math.max(1e-9, (path[k] as number) - (path[k - row] as number));
  const after = Math.max(1e-9, (path[k + row] as number) - (path[k] as number));
  const p = ((path[k + c] as number) - (path[k - row + c] as number)) / before;
  const q = ((path[k + row + c] as number) - (path[k + c] as number)) / after;
  if (p * q <= 0) return 0;
  return (3 * (before + after)) / ((2 * after + before) / p + (after + 2 * before) / q);
}
