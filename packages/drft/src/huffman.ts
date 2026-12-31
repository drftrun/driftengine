/**
 * Codes for bytes by how often each comes: how long every one is, and its bits. One responsibility: the codes both ways of a plane (`planes.ts`, `repeats.ts`) are told in.
 */

/** No code is longer than this, so that one look at so many bits finds it. */
export const LONGEST = 15;

/** How long each code is, none longer than fifteen bits. */
export function lengthsOf(counts: Float64Array): Uint8Array {
  const used = [...counts.keys()].filter((code) => (counts[code] as number) > 0);
  const lengths = new Uint8Array(counts.length);
  if (used.length === 1) {
    lengths[used[0] as number] = 1;
    return lengths;
  }
  /* Package-merge: the shortest codes there are under the limit. */
  const leaves = used
    .map((code) => ({ weight: counts[code] as number, codes: [code] }))
    .sort((a, b) => a.weight - b.weight || (a.codes[0] as number) - (b.codes[0] as number));
  let row = leaves;
  for (let bit = 1; bit < LONGEST; bit++) {
    const pairs: typeof leaves = [];
    for (let i = 0; i + 1 < row.length; i += 2) {
      const [a, b] = [row[i] as (typeof row)[0], row[i + 1] as (typeof row)[0]];
      pairs.push({ weight: a.weight + b.weight, codes: [...a.codes, ...b.codes] });
    }
    const next: typeof leaves = [];
    for (let i = 0, j = 0; i < leaves.length || j < pairs.length;) {
      const [leaf, pair] = [leaves[i], pairs[j]];
      if (pair === undefined || (leaf !== undefined && leaf.weight <= pair.weight)) {
        next.push(leaf as (typeof leaves)[0]);
        i += 1;
      } else {
        next.push(pair);
        j += 1;
      }
    }
    row = next;
  }
  for (const { codes } of row.slice(0, 2 * leaves.length - 2))
    for (const code of codes) lengths[code] = (lengths[code] as number) + 1;
  return lengths;
}

/** Each code's bits, lowest first, from how long they are. */
export function codesOf(lengths: Uint8Array): Uint16Array {
  const codes = new Uint16Array(lengths.length);
  let next = 0;
  for (let length = 1; length <= LONGEST; length++) {
    for (let code = 0; code < lengths.length; code++) {
      if (lengths[code] !== length) continue;
      let turned = 0;
      for (let bit = 0; bit < length; bit++)
        if ((next >> bit) & 1) turned |= 1 << (length - 1 - bit);
      codes[code] = turned;
      next += 1;
    }
    next <<= 1;
  }
  return codes;
}
