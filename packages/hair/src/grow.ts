/**
 * Single hairs out of locks: what each hair is of its lock, decided once, and where that puts it.
 *
 * `growHairs` decides, on the processor, once. Where each hair then is follows from where its lock is, in every frame that it
 * moves, and is worked out on the device (`shaders/grow.ts`). `placeOfHair` is the same arithmetic here: what the device is held to
 * (`scripts/hair-parity.mjs`), and what a test can ask.
 */
import type { HairLocks, HairShape } from './locks.ts';
import { countLocks } from './locks.ts';

/** What a hair is, in numbers. */
export const SEED_FLOATS = 16;
/** Where in them each is. The first twelve are its place in its lock and the last four its own. */
export const SEED = {
  lock: 0,
  across: 1,
  up: 2,
  ends: 3,
  wave: 4,
  turns: 5,
  starts: 6,
  strays: 7,
  goes: 8,
  lifts: 9,
  /** How far along its lock it begins, or a head of hair has a rim like a cap's. */
  begin: 10,
  tone: 12,
  thick: 13,
  chance: 14,
  begins: 15,
} as const;

/** How a head of hair is grown out of its locks: how many hairs, and how much they differ from each other. */
export interface GrowOptions {
  /** How many hairs, about: each lock has a whole number of them. */
  readonly hairs?: number;
  /** How much each has of a wave of its own, 0 for none and 1 for as much as hair that is straight. Curls are the locks'. */
  readonly wave?: number;
  /** How many in a hundred go their own way. */
  readonly strays?: number;
  /** How much shorter than its lock a hair may be, from 0 to 1. */
  readonly uneven?: number;
  readonly seed?: number;
}

/** Every hair of a head as what makes it itself: which lock it is of, where in it, and how it differs. Where it is follows from the locks. */
export interface Hairs {
  readonly count: number;
  /** `SEED_FLOATS` a hair. In no order of the locks, so that the first tenth of them is a tenth of every part of the head. */
  readonly seeds: Float32Array;
}

/** Numbers from 0 to 1 that are the same in every run: a hair is where it was the last time. */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grow as many hairs as asked for out of locks, the same ones each time. Any first part of them is an even sample of the whole head. */
export function growHairs(locks: HairLocks, options: GrowOptions = {}): Hairs {
  const { hairs = 60_000, wave = 1, strays = 4, uneven = 0.3, seed = 41 } = options;
  const locksIn = countLocks(locks);
  if (!(hairs >= locksIn))
    throw new Error(`hair: ${hairs} hairs are fewer than one for each of ${locksIn} locks`);
  const roll = dice(seed);
  const shares = Array.from(
    { length: locksIn },
    (_, k) => Math.max(0, locks.share?.[k] ?? 1) * Math.max(1e-5, locks.wide[k * 2] as number),
  );
  const all = shares.reduce((a, b) => a + b, 0) || 1;
  const each = shares.map((share) => Math.max(1, Math.round((share / all) * hairs)));
  const count = each.reduce((a, b) => a + b, 0);
  /* Shuffled as it is dealt: who draws only the first so many draws a little of every lock. */
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(roll() * (i + 1));
    [order[i], order[j]] = [order[j] as number, order[i] as number];
  }
  const seeds = new Float32Array(count * SEED_FLOATS);
  let hair = 0;
  for (let k = 0; k < locksIn; k += 1)
    for (let c = 0; c < (each[k] as number); c += 1) {
      const o = (order[hair] as number) * SEED_FLOATS;
      hair += 1;
      const [angle, far] = [roll() * Math.PI * 2, Math.sqrt(roll())];
      seeds[o + SEED.lock] = k;
      seeds[o + SEED.across] = Math.cos(angle) * far;
      seeds[o + SEED.up] = Math.sin(angle) * far;
      seeds[o + SEED.ends] = 1 - roll() ** 2 * uneven;
      seeds[o + SEED.wave] = (0.4 + roll()) * 0.0011 * wave;
      seeds[o + SEED.turns] = 2 + roll() * 3;
      seeds[o + SEED.starts] = roll() * Math.PI * 2;
      seeds[o + SEED.strays] = roll() * 100 < strays ? 1 + roll() * 2 : 0;
      seeds[o + SEED.goes] = (roll() + roll() - 1) * 0.004;
      seeds[o + SEED.lifts] = roll() * 0.0025;
      seeds[o + SEED.begin] = roll() ** 2 * 0.06 * Math.min(1, uneven / 0.3);
      seeds[o + SEED.tone] = Math.min(1, 0.52 + 0.38 * roll() + 0.2 * roll());
      seeds[o + SEED.thick] = 0.7 + roll() * 0.6;
      seeds[o + SEED.chance] = roll();
      seeds[o + SEED.begins] = roll();
    }
  return { count, seeds };
}

type V = [number, number, number];
const unit = (v: V): V => {
  const l = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Where a hair is so far along itself, from 0 at its root to 1 at its end. `now` is where its locks are: `HairMotion`, or as they were modelled. */
export function placeOfHair(
  locks: HairLocks,
  { seeds }: Hairs,
  hair: number,
  along: number,
  now: HairShape = locks,
): V {
  const { steps, wide } = locks;
  const { line, out } = now;
  const of = (name: keyof typeof SEED): number => seeds[hair * SEED_FLOATS + SEED[name]] as number;
  const lock = of('lock');
  const last = steps - 1;
  const at = (s: number, from: Float32Array): V => {
    const o = (lock * steps + Math.min(last, Math.max(0, s))) * 3;
    return [from[o] as number, from[o + 1] as number, from[o + 2] as number];
  };
  const u = (of('begin') + along * (of('ends') - of('begin'))) * last;
  const i = Math.min(last - 1, Math.floor(u));
  const f = u - i;
  /* Through the line's places smoothly, or a lock of twelve is seen to have twelve. */
  const [a, b, c, d] = [at(i - 1, line), at(i, line), at(i + 1, line), at(i + 2, line)];
  const p = [0, 1, 2].map((q) => {
    const [pa, pb, pc, pd] = [a[q], b[q], c[q], d[q]] as [number, number, number, number];
    return (
      pb + 0.5 * f * (pc - pa + f * (2 * pa - 5 * pb + 4 * pc - pd + f * (3 * (pb - pc) + pd - pa)))
    );
  }) as V;
  const [n0, n1] = [at(i, out), at(i + 1, out)];
  const face = unit([0, 1, 2].map((q) => (n0[q] as number) * (1 - f) + (n1[q] as number) * f) as V);
  const side = unit(cross([c[0] - b[0], c[1] - b[1], c[2] - b[2]], face));
  const [root, tip] = [wide[lock * 2] as number, wide[lock * 2 + 1] as number];
  const r = (root * Math.max(0, 1 - along) ** 0.8 + tip * along) * 0.62;
  const [t2, own] = [along * along, of('strays')];
  const across =
    of('across') * r +
    of('goes') * t2 * (1 + own * 2) +
    of('wave') * Math.sin(along * of('turns') * 3 + of('starts')) * along;
  /* Never into the head: a lock lies on it by its lower side. */
  const up =
    (of('up') * 0.5 + 0.5) * r +
    of('lifts') * t2 * (1 + own * 2.5) +
    of('wave') * Math.cos(along * of('turns') * 2.3 + of('starts')) * along;
  return [0, 1, 2].map(
    (q) => (p[q] as number) + (side[q] as number) * across + (face[q] as number) * up,
  ) as V;
}
