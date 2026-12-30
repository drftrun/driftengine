/**
 * What `Hair` asks of whoever moves it, for a game whose hair swings by rules of its own: guides it works out itself, plaits, a hat that presses down on some of it.
 *
 * A cut has thousands of locks and a few hundred that are worked out. `HairMotion` chooses those by itself and has the rest go after them; a game that has guides already says which lock goes after which, and the graphics
 * card adds that up as it does for the engine's own. Give it to `HairOptions.moves`.
 *
 * What it gives up is a guess: nothing here finds a guide for a lock nobody named, and that one stays where it was combed.
 */
import type { HairLocks } from './locks.ts';
import type { HairSolids } from './motion.ts';

/** How the locks that are not worked out go after those that are. */
export interface HairFollowers {
  /** How many locks go anywhere at all. */
  readonly count: number;
  /** For each of them eight numbers of four bytes: the lock and its three guides as whole numbers, then how much of a say each guide has, which are one together, and nothing. */
  ties(): ArrayBuffer;
  /** Corners of boxes round every lock where it is now, three numbers each, for how large the hair is on the whole. */
  boxes(moves: Pick<HairMoves, 'guideLine'>): Float32Array;
  /** How far each place of each guide is from where it was combed, and which way is out of the head there less which way was: two rows of four a place, into `into`. */
  send(guideLine: Float32Array, guideOut: Float32Array, into: Float32Array): void;
}

/** What moves a head of hair. `HairMotion` is one. */
export interface HairMoves {
  /** Whether the last `step` moved any of it by more than can be seen: nothing is sent and nothing grown anew where it did not. */
  readonly hasMoved: boolean;
  /** Where every place of every lock is and which way is out of the head there, as `HairLocks` has them. Asked for only where `followers` is null. */
  readonly line: Float32Array;
  readonly out: Float32Array;
  /** The guides alone, in whatever order `followers` reads them in. */
  readonly guideLine: Float32Array;
  readonly guideOut: Float32Array;
  /** How many guides `followers.send` tells of. */
  readonly guides: { readonly length: number };
  readonly followers: HairFollowers | null;
  step(head: ArrayLike<number>, dtSec: number, solids?: HairSolids, wind?: ArrayLike<number>): void;
  reset(): void;
  tell(joints: ArrayLike<number> | null): void;
}

/** How many guides a lock may have. */
const AFTER = 3;

/**
 * Followers by name: the lock `who[i]` goes after the guide `by[i]`, all the way it goes. `combed` is the guides where they were when the hair was combed, as `guideLine` has them later. A lock is named up to three times,
 * and is then in the middle of where its guides would have taken it, or by `says` where that is given.
 */
export function ledBy(
  locks: HairLocks,
  combed: { readonly line: Float32Array; readonly out: Float32Array },
  who: ArrayLike<number>,
  by: ArrayLike<number>,
  says?: ArrayLike<number>,
): HairFollowers {
  const { steps } = locks;
  const wide = steps * 3;
  const guides = combed.line.length / wide;
  if (!Number.isInteger(guides) || combed.out.length !== combed.line.length)
    throw new Error(
      `hair: ${combed.line.length} numbers are no whole number of guides of ${steps} places`,
    );
  const of = new Map<number, { readonly guide: number; readonly say: number }[]>();
  for (let i = 0; i < who.length; i += 1) {
    const [lock, guide] = [who[i] as number, by[i] as number];
    if (!(guide >= 0 && guide < guides))
      throw new Error(`hair: lock ${lock} goes after guide ${guide}, and there are ${guides}`);
    if (!(lock >= 0 && (lock + 1) * wide <= locks.line.length))
      throw new Error(`hair: there is no lock ${lock}`);
    const own = of.get(lock) ?? [];
    if (own.length === AFTER)
      throw new Error(`hair: lock ${lock} goes after more than ${AFTER} guides`);
    own.push({ guide, say: says?.[i] ?? 1 });
    of.set(lock, own);
  }
  /* A box for each place of each guide, round all that goes after it as it was combed; first one round what goes nowhere. */
  const rest = new Float32Array((1 + guides * steps) * 6);
  for (let b = 0; b < rest.length; b += 6) {
    rest.fill(Infinity, b, b + 3);
    rest.fill(-Infinity, b + 3, b + 6);
  }
  for (let k = 0; k * wide < locks.line.length; k += 1)
    for (const { guide } of of.get(k) ?? [{ guide: -1 }])
      for (let s = 0; s < steps; s += 1) {
        const b = guide < 0 ? 0 : (1 + guide * steps + s) * 6;
        for (let c = 0; c < 3; c += 1) {
          const x = locks.line[k * wide + s * 3 + c] as number;
          rest[b + c] = Math.min(rest[b + c] as number, x);
          rest[b + 3 + c] = Math.max(rest[b + 3 + c] as number, x);
        }
      }
  const now = rest.slice();
  return {
    count: of.size,
    ties() {
      const bytes = new ArrayBuffer(of.size * 32);
      const [whole, part] = [new Uint32Array(bytes), new Float32Array(bytes)];
      let o = 0;
      for (const [lock, own] of of) {
        const all = own.reduce((sum, { say }) => sum + say, 0) || 1;
        whole[o] = lock;
        for (let a = 0; a < AFTER; a += 1) {
          whole[o + 1 + a] = own[a]?.guide ?? (own[0] as { guide: number }).guide;
          part[o + 4 + a] = (own[a]?.say ?? 0) / all;
        }
        o += 8;
      }
      return bytes;
    },
    boxes({ guideLine: line }) {
      for (let i = 0, b = 6; i < line.length; i += 3, b += 6)
        for (let c = 0; c < 3; c += 1) {
          const far = (line[i + c] as number) - (combed.line[i + c] as number);
          now[b + c] = (rest[b + c] as number) + far;
          now[b + 3 + c] = (rest[b + 3 + c] as number) + far;
        }
      return now;
    },
    send(line, out, into) {
      for (let i = 0, to = 0; i < line.length; i += 3, to += 8)
        for (let c = 0; c < 3; c += 1) {
          into[to + c] = (line[i + c] as number) - (combed.line[i + c] as number);
          into[to + 4 + c] = (out[i + c] as number) - (combed.out[i + c] as number);
        }
    },
  };
}
