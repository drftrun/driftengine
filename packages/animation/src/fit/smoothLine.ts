/**
 * A line through a few places that something is given over time: what is worked out for a clip is worked out there and nowhere between, so whatever comes
 * of it cannot tremble. A cubic B-spline, which passes near its places and not through them; one that goes round has its last places be its first.
 *
 * What it gives up is anything quicker than two of its places apart: a push that has to be there for a twentieth of a second and gone is spread over a
 * quarter. More places are what changes that, and with them comes the tremble.
 */
export interface SmoothLine {
  /** How many places there are. */
  readonly count: number;
  /** For each moment the four places it is made of, and how much of each. */
  readonly at: Int32Array;
  readonly by: Float64Array;
}

/** A line of so many stretches, for moments told as how much of the way from its beginning to its end each is. */
export function smoothLine(
  moments: ArrayLike<number>,
  stretches: number,
  isRound: boolean,
): SmoothLine {
  const count = isRound ? Math.max(4, stretches) : Math.max(1, stretches) + 3;
  const long = isRound ? count : count - 3;
  const at = new Int32Array(moments.length * 4);
  const by = new Float64Array(moments.length * 4);
  for (let f = 0; f < moments.length; f += 1) {
    const x = Math.max(0, Math.min(1, moments[f] as number)) * long;
    const q = isRound ? Math.floor(x) : Math.min(Math.floor(x), long - 1);
    const u = x - q;
    const shares = [
      (1 - u) ** 3 / 6,
      (3 * u ** 3 - 6 * u * u + 4) / 6,
      (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6,
      u ** 3 / 6,
    ];
    shares.forEach((share, c) => {
      at[f * 4 + c] = isRound ? (q + c) % count : q + c;
      by[f * 4 + c] = share;
    });
  }
  return { count, at, by };
}

/** What a line has at one moment, `wide` numbers of it, from what it has at its places. */
export function lineAt(
  { at, by }: SmoothLine,
  moment: number,
  places: Float64Array,
  wide: number,
  out: Float64Array,
): void {
  out.fill(0);
  for (let c = 0; c < 4; c += 1) {
    const share = by[moment * 4 + c] as number;
    const o = (at[moment * 4 + c] as number) * wide;
    for (let i = 0; i < wide; i += 1)
      out[i] = (out[i] as number) + share * (places[o + i] as number);
  }
}

/** And the other way: what is wanted of it at a moment, told to the places it is made of. */
export function lineBack(
  { at, by }: SmoothLine,
  moment: number,
  wanted: Float64Array,
  wide: number,
  places: Float64Array,
): void {
  for (let c = 0; c < 4; c += 1) {
    const share = by[moment * 4 + c] as number;
    const o = (at[moment * 4 + c] as number) * wide;
    for (let i = 0; i < wide; i += 1)
      places[o + i] = (places[o + i] as number) + share * (wanted[i] as number);
  }
}
