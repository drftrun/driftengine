/**
 * How the search for what a clip gives goes down: by steps as long for what is asked for a little as for what is asked for much (Adam, of Kingma and Ba), and with
 * what is given going evenly from place to place.
 *
 * What it gives up is an end that is the very best one: it comes near it, and stops when its steps are over.
 */

/** What a line costs for how unevenly it goes from place to place, as what each place is asked for by it. */
export function evened(
  places: Float64Array,
  wide: number,
  isRound: boolean,
  wanted: Float64Array,
  much: number,
): void {
  const count = places.length / wide;
  for (let k = isRound ? 0 : 1; k < (isRound ? count : count - 1); k += 1) {
    const [a, b, c] = [(k + count - 1) % count, k, (k + 1) % count].map((p) => p * wide) as [
      number,
      number,
      number,
    ];
    for (let i = 0; i < wide; i += 1) {
      const by =
        2 *
        much *
        ((places[a + i] as number) - 2 * (places[b + i] as number) + (places[c + i] as number));
      wanted[a + i] = (wanted[a + i] as number) + by;
      wanted[b + i] = (wanted[b + i] as number) - 2 * by;
      wanted[c + i] = (wanted[c + i] as number) + by;
    }
  }
}

/** Down a slope by steps that are as long for what is asked for a little as for what is asked for much. */
export class Descent {
  readonly wanted: Float64Array;
  private readonly mean: Float64Array;
  private readonly spread: Float64Array;
  private steps = 0;

  constructor(private readonly places: Float64Array) {
    this.wanted = new Float64Array(places.length);
    this.mean = new Float64Array(places.length);
    this.spread = new Float64Array(places.length);
  }
  begin(): void {
    this.wanted.fill(0);
  }
  go(quick: number): void {
    const { places, wanted, mean, spread } = this;
    this.steps += 1;
    const a = 1 - 0.9 ** this.steps;
    const b = 1 - 0.999 ** this.steps;
    for (let i = 0; i < places.length; i += 1) {
      const g = wanted[i] as number;
      const m = (mean[i] = 0.9 * (mean[i] as number) + 0.1 * g);
      const s = (spread[i] = 0.999 * (spread[i] as number) + 0.001 * g * g);
      places[i] = (places[i] as number) - (quick * (m / a)) / (Math.sqrt(s / b) + 1e-8);
    }
  }
}
