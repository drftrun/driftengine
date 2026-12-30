/**
 * Somebody who speaks and is nobody, for the tests: a throat, a mouth with two resonances and a hiss, told letter by letter when to do what. A recording would have to be somebody's, and nobody knows of one when its lips are shut.
 */
export type Letter = 'a' | 'e' | 'i' | 'o' | 'u' | 'm' | 'n' | 'p' | 't' | 'f' | 's' | '_';
export interface Spoken {
  readonly samples: Float32Array;
  readonly rate: number;
  readonly at: readonly { readonly letter: Letter; readonly from: number; readonly to: number }[];
}
const LASTS: Readonly<Record<Letter, number>> = {
  a: 0.14,
  e: 0.12,
  i: 0.12,
  o: 0.13,
  u: 0.12,
  m: 0.08,
  n: 0.07,
  p: 0.09,
  t: 0.08,
  f: 0.1,
  s: 0.11,
  _: 0.2,
};
const VOWELS: Readonly<Partial<Record<Letter, readonly [number, number]>>> = {
  a: [780, 1300],
  e: [480, 1850],
  i: [290, 2250],
  o: [470, 860],
  u: [310, 780],
};
/** Where the second resonance of a vowel sets out from after a consonant: low behind lips, high behind a tongue. */
const FROM: Readonly<Partial<Record<Letter, number>>> = {
  m: 750,
  p: 750,
  f: 900,
  n: 1750,
  t: 1800,
  s: 1650,
};

export function speak(
  letters: string,
  {
    pitch = 120,
    rate = 24_000,
    higher = 1,
  }: { readonly pitch?: number; readonly rate?: number; readonly higher?: number } = {},
): Spoken {
  const all = [...letters] as Letter[];
  const at: { letter: Letter; from: number; to: number }[] = [];
  let t = 0;
  for (const letter of all) {
    at.push({ letter, from: t, to: t + LASTS[letter] });
    t += LASTS[letter];
  }
  const samples = new Float32Array(Math.ceil(t * rate));
  let seed = 77;
  const noise = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const states = Array.from({ length: 4 }, () => [0, 0]);
  const resonate = (k: number, x: number, f: number, wide: number): number => {
    const r = Math.exp((-Math.PI * wide) / rate);
    const [a, b] = [2 * r * Math.cos((2 * Math.PI * f) / rate), -r * r];
    const s = states[k]!;
    const y = (1 - a - b) * x + a * s[0]! + b * s[1]!;
    [s[1], s[0]] = [s[0]!, y];
    return y;
  };
  let [phase, k, before, f1, f2] = [0, 0, 0, 500, 1500];
  let hissed = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const now = i / rate;
    while (k < at.length - 1 && now >= at[k]!.to) k += 1;
    const { letter, from, to } = at[k]!;
    const into = now - from;
    phase += (pitch * (1 + 0.06 * Math.sin(now * 5))) / rate;
    if (phase > 1) phase -= 1;
    /* It opens slowly and shuts at once, which is where all that is high in a voice comes from. */
    const open =
      phase < 0.4
        ? 0.5 - 0.5 * Math.cos((Math.PI * phase) / 0.4)
        : phase < 0.52
          ? Math.cos((Math.PI * (phase - 0.4)) / 0.24)
          : 0;
    const throat = open - before;
    before = open;
    const vowel = VOWELS[letter];
    const next = VOWELS[at[k + 1]?.letter ?? '_'];
    const goal1 =
      (vowel?.[0] ?? (letter === 'm' || letter === 'n' ? 250 : (next?.[0] ?? 400))) * higher;
    const goal2 = (vowel?.[1] ?? FROM[letter] ?? 1400) * higher;
    /* A mouth is on its way for a fifteenth of a second, and what shuts it is there at once. */
    const go = 1 - Math.exp(-1 / ((vowel === undefined ? 0.008 : 0.024) * rate));
    f1 += (goal1 - f1) * go;
    f2 += (goal2 - f2) * go;
    const edge = Math.min(1, into / 0.012, (to - now) / 0.012);
    const isNose = letter === 'm' || letter === 'n';
    const voiced = resonate(
      2,
      resonate(1, resonate(0, throat * 14, f1, 70), f2, 110) * (isNose ? 0.02 : 1),
      2700 * higher,
      180,
    );
    const hum = isNose ? resonate(3, throat * 5, 230, 60) : 0;
    let y = 0;
    if (vowel !== undefined) y = voiced * Math.min(1, 0.4 + into / 0.03) * 3;
    else if (isNose) y = hum * 1.1 * edge + voiced * 0.4;
    else if (letter === 's') y = (-hissed + (hissed = noise())) * 0.13 * edge;
    else if (letter === 'f') y = noise() * 0.022 * edge;
    else if ((letter === 'p' || letter === 't') && to - now < 0.018)
      y = noise() * (letter === 'p' ? 0.05 : 0.12);
    samples[i] = y + noise() * 0.0006;
  }
  let most = 0;
  for (const x of samples) most = Math.max(most, Math.abs(x));
  return { samples: samples.map((x) => (x / most) * 0.8), rate, at };
}
