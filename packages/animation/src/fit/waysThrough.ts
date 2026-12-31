/**
 * One way chosen for each of some moments so that all of them together cost least. One responsibility: the search, whatever a way is: a knee that goes round, an arm that is swung aside.
 *
 * A picture that is put right by itself goes one way and the next the other. Told what each way costs at each moment and what it costs to go from one to the next, the whole of it is known before any of it is moved.
 *
 * What it gives up is a way between two that are tried. What would make it wrong is a time so short that nothing of it is a moment.
 */

/** From when to when a number is more than `much`: two times that are nearer than `apart` are one. */
export function timesOf(
  deep: readonly number[],
  much: number,
  apart: number,
): (readonly [number, number])[] {
  const found: [number, number][] = [];
  deep.forEach((is, f) => {
    if (is <= much) return;
    const last = found.at(-1);
    if (last !== undefined && f - last[1] <= apart) last[1] = f;
    else found.push([f, f]);
  });
  return found;
}

/** The moments that are asked: from the first picture to the last, some way apart. */
export function momentsOf(from: number, to: number, step: number): readonly number[] {
  const count = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: count + 1 }, (_, m) => Math.round(from + ((to - from) * m) / count));
}

/** Of all paths through the moments the one that costs least, as which way it is at each. `goes` is what it costs from way `k` to way `i`, at `i * ways + k`. */
export function cheapest(costs: readonly Float64Array[], goes: Float64Array): readonly number[] {
  let sums = costs[0] as Float64Array;
  const ways = sums.length;
  const from: Uint16Array[] = [];
  for (const cost of costs.slice(1)) {
    const next = new Float64Array(ways).fill(Infinity);
    const best = new Uint16Array(ways);
    for (let i = 0; i < ways; i += 1) {
      if (cost[i] === Infinity) continue;
      for (let k = 0; k < ways; k += 1) {
        const sum = (sums[k] as number) + (goes[i * ways + k] as number);
        if (sum < (next[i] as number)) [next[i], best[i]] = [sum, k];
      }
      next[i] = (next[i] as number) + (cost[i] as number);
    }
    from.push(best);
    sums = next;
  }
  let at = 0;
  for (let i = 1; i < sums.length; i += 1) if ((sums[i] as number) < (sums[at] as number)) at = i;
  const path = [at];
  for (let m = from.length - 1; m >= 0; m -= 1)
    path.push((at = (from[m] as Uint16Array)[at] as number));
  return path.reverse();
}

/** Where a picture is among the moments: after which of them, and how far on to the next, by and by. */
export function amongst(moments: readonly number[], f: number): readonly [number, number] {
  let m = 0;
  while (m < moments.length - 2 && f >= (moments[m + 1] as number)) m += 1;
  const [from, to] = [moments[m] as number, moments[m + 1] ?? (moments[m] as number) + 1];
  const u = Math.max(0, Math.min(1, (f - from) / (to - from)));
  return [m, u * u * (3 - 2 * u)];
}
