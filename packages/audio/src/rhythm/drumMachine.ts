/**
 * Beats made here, so that where each kick is struck is known to the sample. The voices are the ones the
 * detector has to tell apart: a drum whose pitch falls, a distorted 808 that holds an octave below it, a
 * clap whose body reaches down to it, a snare and a hat.
 *
 * For the tests of the two detectors, and nothing else. What their weights were fitted on is elsewhere, eight beats of another synthesiser and twelve songs, so
 * this is music the detector has not seen; `kicks.ts` gives its scores on that.
 */
type Voice = (t: number, noise: () => number) => number;

const fall = (t: number, from: number, to: number, rate: number): number =>
  2 * Math.PI * (to * t + ((from - to) * (1 - Math.exp(-rate * t))) / rate);

const VOICES = {
  kick: (t, noise) =>
    Math.sin(fall(t, 160, 48, 32)) * Math.exp(-9 * t) + (t < 0.003 ? 0.4 * noise() : 0),
  bass: (t) =>
    0.8 *
    Math.tanh(2.2 * Math.sin(2 * Math.PI * 52 * t) * Math.min(1, t / 0.004) * Math.exp(-1.6 * t)),
  clap: (t, noise) =>
    (Math.sin(2 * Math.PI * 190 * t) * 0.25 + noise() * 0.6) *
    Math.exp(-28 * t) *
    (t < 0.024 ? 0.5 + 0.5 * Math.cos(2 * Math.PI * 125 * t) : 1),
  snare: (t, noise) => (Math.sin(2 * Math.PI * 185 * t) * 0.5 + noise() * 0.5) * Math.exp(-20 * t),
  hat: (t, noise) => noise() * 0.25 * Math.exp(-60 * t),
} as const satisfies Record<string, Voice>;

const LOUD: Record<string, number> = { X: 1, x: 0.7, o: 0.45 };

export interface Beat {
  readonly bpm: number;
  /** Sixteenths, one bar or more, repeated. */
  readonly parts: Partial<Record<keyof typeof VOICES, string>>;
}

export function play({ bpm, parts }: Beat, seconds: number, rate = 22050) {
  const out = new Float32Array(Math.floor(seconds * rate));
  const step = 60 / bpm / 4;
  const kicks: number[] = [];
  let seed = 9;
  const noise = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const [name, steps] of Object.entries(parts)) {
    const voice = VOICES[name as keyof typeof VOICES] as Voice;
    for (let i = 0; i * step < seconds - 0.1; i++) {
      const loud = LOUD[steps[i % steps.length] as string];
      if (loud === undefined) continue;
      const start = Math.round(i * step * rate);
      if (name === 'kick') kicks.push(start / rate);
      for (let k = 0; start + k < out.length && k < rate * 1.2; k++) {
        out[start + k] = (out[start + k] as number) + 0.7 * loud * voice(k / rate, noise);
      }
    }
  }
  /* A master's limiter, which is where a loud mix's harmonics come from. */
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(1.2 * (out[i] as number));
  return { samples: out, kicks };
}

export function judge(found: readonly number[], kicks: readonly number[], within = 0.035) {
  const free = new Set(found);
  const late: number[] = [];
  for (const kick of kicks) {
    const near = [...free].filter((at) => Math.abs(at - kick) <= within);
    near.sort((a, b) => Math.abs(a - kick) - Math.abs(b - kick));
    if (near[0] === undefined) continue;
    free.delete(near[0]);
    late.push(near[0] - kick);
  }
  const worst = late.reduce((most, each) => Math.max(most, Math.abs(each)), 0);
  return { found: late.length / kicks.length, invented: free.size, worst };
}
