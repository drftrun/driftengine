/**
 * The locks of a cut as `@driftengine/hair` takes them, for somebody whose hair is drawn hair by hair: the same lines their cards are made of,
 * where they grow on this head.
 */
import type { HairLocks } from '@driftengine/hair';
import { cutOf } from './cut.ts';
import type { PersonFile } from './file.ts';
import { layOn, skinUnder } from './lie.ts';
import type { Stance } from './shape.ts';

/** What a lock grown between the others has of the hairs, where one of those has about 1.3: it is short, and what is over it covers most of it. */
const BETWEEN = 0.75;
/** And a stray wisp, for each card it is: a few hairs, or it stands up by itself as a sprout. */
const WISPS = 0.12;

/** Null where the cut is none, or none that the file has. `points` is where the skin is and `normals` which way it faces, as they stand. */
export function locksOf(
  file: PersonFile,
  look: { readonly cut: string; readonly fullness: number; readonly length: number },
  points: Float32Array,
  normals: Float32Array,
  stance: Stance,
): HairLocks | null {
  const cut = cutOf(file, look.cut);
  if (cut === null) return null;
  const { steps } = file.head;
  const size = stance.takes[stance.names.indexOf('head') * 12] as number;
  const { normal, on, wide, cards, swings } = cut;
  const count = on.length;
  const n = count * (steps + 1);
  const locks = {
    steps: steps + 1,
    line: new Float32Array(n * 3),
    out: new Float32Array(normal),
    wide: new Float32Array(count * 2),
    share: new Float32Array(count),
    free: new Float32Array(n),
  };
  const long = Math.min(1, look.length);
  const lies = layOn(cut, steps, points, skinUnder(cut, points, normals, size));
  for (let k = 0; k < count; k += 1) {
    const first = k * (steps + 1);
    locks.wide[k * 2] = (wide[k * 2] as number) * size * (0.8 + 0.2 * look.fullness);
    locks.wide[k * 2 + 1] = (wide[k * 2 + 1] as number) * size;
    /* As many as the cards it was given. */
    const many = cards[k] as number;
    locks.share[k] = k >= cut.own ? BETWEEN : many < 0.5 ? WISPS * many : 0.35 + many;
    for (let s = 0; s <= steps; s += 1) {
      /* Cut shorter: the same places over less of the line. */
      const u = s * long;
      const i = Math.min(steps - 1, Math.floor(u));
      const f = u - i;
      for (let c = 0; c < 3; c += 1) {
        const root = lies[first * 3 + c] as number;
        const [a, b] = [
          lies[(first + i) * 3 + c] as number,
          lies[(first + i + 1) * 3 + c] as number,
        ];
        const grown = a + (b - a) * f - root;
        locks.line[(first + s) * 3 + c] =
          root + grown * Math.max(1, 1 + (look.length - 1) * (s / steps));
      }
      const own = swings[first + i] as number;
      locks.free[first + s] = Math.min(1, own + ((swings[first + i + 1] as number) - own) * f);
    }
  }
  return locks;
}

/** Where the skull is under a head of hair, from where the hair grows: its middle, and how far its skin is from there. */
export function skullOf(
  { line, steps }: HairLocks,
  size: number,
): readonly [number, number, number, number] {
  const count = line.length / (steps * 3);
  const middle: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < count; k += 1)
    for (let c = 0; c < 3; c += 1)
      middle[c] = (middle[c] as number) + (line[k * steps * 3 + c] as number) / count;
  /* Hair grows on the upper half of it, and forward of its middle more than behind. */
  middle[1] -= 0.03 * size;
  let reach = 0;
  for (let k = 0; k < count; k += 1) {
    const o = k * steps * 3;
    reach +=
      Math.hypot(
        (line[o] as number) - middle[0],
        (line[o + 1] as number) - middle[1],
        (line[o + 2] as number) - middle[2],
      ) / count;
  }
  return [...middle, reach * 0.92];
}
