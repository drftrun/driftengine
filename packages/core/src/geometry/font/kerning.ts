/**
 * How two glyphs stand together: what a font takes from between an A and a V.
 *
 * From `GPOS`, where a font of this century keeps it, and from the old `kern` table where there is nothing there.
 * Only what is said of pairs under the `kern` feature is read, and of that only how far the second moves along the
 * line. Everything else those tables can say belongs to scripts that need a shaper.
 */

/** In the font's units, added between `left` and `right`. */
export type Kerning = (left: number, right: number) => number;

const NONE: Kerning = () => 0;

export function readKerning(gpos: DataView | undefined, kern: DataView | undefined): Kerning {
  const features = gpos === undefined ? [] : kernFeatures(gpos);
  if (gpos !== undefined && features.length > 0) {
    return (left, right) => {
      for (const lookups of features) {
        let sum = 0;
        for (const tables of lookups) {
          for (const at of tables) {
            const found = inPairs(gpos, at, left, right);
            if (found === null) continue;
            /* The first table of a lookup to say anything has the last word of it, and the next lookup adds. */
            sum += found;
            break;
          }
        }
        if (sum !== 0) return sum;
      }
      return 0;
    };
  }
  return kern === undefined ? NONE : oldKerning(kern);
}

/**
 * The tables of pairs under each `kern` feature, by its lookups. A font of several scripts may have one for each,
 * and the first to say anything of a pair is taken to be the one for its script.
 */
function kernFeatures(gpos: DataView): number[][][] {
  const [features, lookups] = [gpos.getUint16(6), gpos.getUint16(8)];
  const seen = new Set<number>();
  const out: number[][][] = [];
  for (let i = 0; i < gpos.getUint16(features); i++) {
    const record = features + 2 + i * 6;
    const feature = features + gpos.getUint16(record + 4);
    if (gpos.getUint32(record) !== 0x6b65726e || seen.has(feature)) continue;
    seen.add(feature);
    const wanted: number[] = [];
    for (let k = 0; k < gpos.getUint16(feature + 2); k++) {
      wanted.push(gpos.getUint16(feature + 4 + k * 2));
    }
    const found = wanted
      .sort((a, b) => a - b)
      .filter((index) => index < gpos.getUint16(lookups))
      .map((index) => pairTables(gpos, lookups + gpos.getUint16(lookups + 2 + index * 2)))
      .filter((tables) => tables.length > 0);
    if (found.length > 0) out.push(found);
  }
  return out;
}

/** Where each table of pairs in a lookup begins. */
function pairTables(gpos: DataView, lookup: number): number[] {
  const out: number[] = [];
  const type = gpos.getUint16(lookup);
  for (let k = 0; k < gpos.getUint16(lookup + 4); k++) {
    let at = lookup + gpos.getUint16(lookup + 6 + k * 2);
    let kind = type;
    if (type === 9) {
      /* Kept further away than two bytes can say. */
      kind = gpos.getUint16(at + 2);
      at += gpos.getUint32(at + 4);
    }
    if (kind === 2) out.push(at);
  }
  return out;
}

const bits = (value: number): number => {
  let count = 0;
  for (let v = value; v !== 0; v &= v - 1) count++;
  return count;
};

/** What one table says of a pair, or null where it says nothing and the next is asked. */
function inPairs(gpos: DataView, at: number, left: number, right: number): number | null {
  const covered = coverage(gpos, at + gpos.getUint16(at + 2), left);
  if (covered < 0) return null;
  const [first, second] = [gpos.getUint16(at + 4), gpos.getUint16(at + 6)];
  /* Of what may be said of the first glyph, how far on the next one starts is the third thing. */
  const sayAdvance = (record: number): number =>
    (first & 4) === 0 ? 0 : gpos.getInt16(record + bits(first & 3) * 2);
  const each = (bits(first) + bits(second)) * 2;
  if (gpos.getUint16(at) === 1) {
    const set = at + gpos.getUint16(at + 10 + covered * 2);
    let [low, high] = [0, gpos.getUint16(set) - 1];
    while (low <= high) {
      const mid = (low + high) >> 1;
      const record = set + 2 + mid * (2 + each);
      const glyph = gpos.getUint16(record);
      if (glyph === right) return sayAdvance(record + 2);
      if (glyph < right) low = mid + 1;
      else high = mid - 1;
    }
    return null;
  }
  const [lefts, rights] = [at + gpos.getUint16(at + 8), at + gpos.getUint16(at + 10)];
  /* A second glyph in none of its classes is one the table has nothing to say of, and the next may. */
  const column = classOf(gpos, rights, right);
  if (column === 0) return null;
  const row = classOf(gpos, lefts, left) * gpos.getUint16(at + 14);
  return sayAdvance(at + 16 + (row + column) * each);
}

function coverage(view: DataView, at: number, glyph: number): number {
  const ranges = view.getUint16(at) === 2;
  let [low, high] = [0, view.getUint16(at + 2) - 1];
  while (low <= high) {
    const mid = (low + high) >> 1;
    const entry = at + 4 + mid * (ranges ? 6 : 2);
    const [first, last] = [view.getUint16(entry), view.getUint16(entry + (ranges ? 2 : 0))];
    if (glyph < first) high = mid - 1;
    else if (glyph > last) low = mid + 1;
    else return ranges ? view.getUint16(entry + 4) + glyph - first : mid;
  }
  return -1;
}

function classOf(view: DataView, at: number, glyph: number): number {
  if (view.getUint16(at) === 1) {
    const index = glyph - view.getUint16(at + 2);
    return index >= 0 && index < view.getUint16(at + 4) ? view.getUint16(at + 6 + index * 2) : 0;
  }
  let [low, high] = [0, view.getUint16(at + 2) - 1];
  while (low <= high) {
    const mid = (low + high) >> 1;
    const entry = at + 4 + mid * 6;
    if (glyph < view.getUint16(entry)) high = mid - 1;
    else if (glyph > view.getUint16(entry + 2)) low = mid + 1;
    else return view.getUint16(entry + 4);
  }
  return 0;
}

/** The `kern` table as TrueType had it: pairs in order, each with its distance. */
function oldKerning(kern: DataView): Kerning {
  /* Apple's begins with a wide version number, and its tables with a wide length. */
  const apple = kern.getUint16(0) === 1;
  const count = apple ? kern.getUint32(4) : kern.getUint16(2);
  let at = apple ? 8 : 4;
  const tables: number[] = [];
  for (let i = 0; i < count && at + 8 < kern.byteLength; i++) {
    const length = apple ? kern.getUint32(at) : kern.getUint16(at + 2);
    const says = kern.getUint16(at + 4);
    const pairs = apple ? (says & 0xe0ff) === 0 : (says & 0xff03) === 1;
    if (pairs) tables.push(at + (apple ? 8 : 6));
    at += length;
  }
  if (tables.length === 0) return NONE;
  return (left, right) => {
    const wanted = left * 65536 + right;
    let sum = 0;
    for (const table of tables) {
      let [low, high] = [0, kern.getUint16(table) - 1];
      while (low <= high) {
        const mid = (low + high) >> 1;
        const entry = table + 8 + mid * 6;
        if (entry + 6 > kern.byteLength) {
          high = mid - 1;
          continue;
        }
        const pair = kern.getUint32(entry);
        if (pair === wanted) {
          sum += kern.getInt16(entry + 4);
          break;
        }
        if (pair < wanted) low = mid + 1;
        else high = mid - 1;
      }
    }
    return sum;
  };
}
