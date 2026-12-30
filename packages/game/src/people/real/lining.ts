/**
 * What joins a person's lips to what is behind them: a strip from the rim of the one to the rim of the other, all the way round.
 *
 * The two are pieces of their own. Shut they lie on each other; opened wide the corners of the lips go back and in, the lining goes with the jaw alone, and whoever looked from the side saw past it and out through the cheek. The strip has
 * a corner on every point of both rims, and each goes where its own rim goes, so there is no shape of a face that parts them.
 */

/** Points in their order round an opening, by their numbers. */
export type Rim = readonly number[];

/** Every rim of a mesh: its open edges, one after another. A point many edges end at is where two rims touch, and is left out. */
export function rimsOf(indices: ArrayLike<number>): Rim[] {
  const after = new Map<number, number>();
  const seen = new Map<string, number>();
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [indices[t + k] as number, indices[t + ((k + 1) % 3)] as number];
      const key = a < b ? `${a} ${b}` : `${b} ${a}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [indices[t + k] as number, indices[t + ((k + 1) % 3)] as number];
      if (seen.get(a < b ? `${a} ${b}` : `${b} ${a}`) === 1) after.set(a, b);
    }
  const rims: Rim[] = [];
  while (after.size > 0) {
    const [first] = after.keys() as unknown as [number];
    const rim: number[] = [];
    for (let at: number | undefined = first; at !== undefined && after.has(at);) {
      rim.push(at);
      const next: number | undefined = after.get(at);
      after.delete(at);
      at = next;
    }
    if (rim.length > 2) rims.push(rim);
  }
  return rims;
}

type At = (point: number) => readonly [number, number, number];
const apart = (a: ArrayLike<number>, b: ArrayLike<number>): number =>
  Math.hypot(
    (a[0] as number) - (b[0] as number),
    (a[1] as number) - (b[1] as number),
    (a[2] as number) - (b[2] as number),
  );

/** How far along a rim each of its points is, from 0 to 1. */
function along(rim: Rim, at: At): number[] {
  const out = [0];
  for (let i = 1; i <= rim.length; i += 1)
    out.push(
      (out[i - 1] as number) + apart(at(rim[i % rim.length] as number), at(rim[i - 1] as number)),
    );
  const whole = out[rim.length] as number;
  return out.map((x) => x / (whole || 1));
}

/**
 * Triangles between two rims, as numbers of points in the first (from 0) and in the second (from the first's length on). The second is taken the way round, and from the point on, that lies nearest to the first.
 */
export function joined(
  first: Rim,
  second: Rim,
  a: At,
  b: At,
): { readonly second: Rim; readonly triangles: number[] } {
  /* Where it begins, and which way it goes: whichever has the points of both closest all the way round. */
  let [best, near]: [Rim, number] = [second, Infinity];
  const [from] = [along(first, a)];
  for (const way of [second, [...second].reverse()])
    for (let start = 0; start < way.length; start += 1) {
      const turned = [...way.slice(start), ...way.slice(0, start)];
      const to = along(turned, b);
      let sum = 0;
      for (let i = 0, j = 0; i < first.length; i += 1) {
        while (
          j + 1 < turned.length &&
          Math.abs((to[j + 1] as number) - (from[i] as number)) <=
            Math.abs((to[j] as number) - (from[i] as number))
        )
          j += 1;
        sum += apart(a(first[i] as number), b(turned[j] as number));
      }
      if (sum < near) [best, near] = [turned, sum];
    }
  const to = along(best, b);
  const [n, m] = [first.length, best.length];
  const triangles: number[] = [];
  for (let i = 0, j = 0; i < n || j < m;) {
    /* Whichever of the two is behind goes on. */
    const isFirst = j === m || (i < n && (from[i + 1] as number) <= (to[j + 1] as number));
    if (isFirst) triangles.push(i % n, (i + 1) % n, n + (j % m));
    else triangles.push(i % n, n + ((j + 1) % m), n + (j % m));
    if (isFirst) i += 1;
    else j += 1;
  }
  return { second: best, triangles };
}
