/**
 * Hair that goes as one with a row of joints: a ponytail, a braid, a bun with an end to it. `HangingChain` of `@driftengine/animation` swings the joints, or a clip does, and the hair is where they are.
 *
 * Left to itself each lock of a ponytail swings alone, and it frays: a tail is held together by what it is tied with and by itself, which no lock knows of. So its places go after the joints, each after the one it
 * hangs by and in between by halves, and everything else of the head swings as it did.
 *
 * What it gives up is a tail that opens as it is thrown. What would make it wrong is loose hair to the shoulders, which has no row to go after.
 */
import type { HairLocks } from './locks.ts';
import { countLocks } from './locks.ts';

/** How far a place of a lock may be from the row for the lock to be a part of it, in metres, along the row or beside its end. */
const NEAR = 0.09;

/**
 * Which places of a cut go after a row of joints, for `HairMotionOptions.tied`: one number for each place, the joint it hangs by and how far on from that to the next, or −1. `row` is where the joints are as the cut
 * was modelled, in the space of its locks, three numbers each, and last where the row ends. A lock is a part of it whose tip lies within `near` of it and past where it begins.
 */
export function tieLocks(locks: HairLocks, row: ArrayLike<number>, near = NEAR): Float32Array {
  const { steps, line } = locks;
  const joints = row.length / 3 - 1;
  if (!(joints >= 1))
    throw new Error('hair: a row to tie it to has a joint and an end at the least');
  const tied = new Float32Array(countLocks(locks) * steps).fill(-1);
  /** Where along the row a place is, less than nought before it begins, and how far from it. */
  const along = (o: number): readonly [number, number] => {
    let [at, far] = [-1, Infinity];
    for (let j = 0; j < joints; j += 1) {
      let [on, long] = [0, 0];
      for (let c = 0; c < 3; c += 1) {
        const bone = (row[j * 3 + 3 + c] as number) - (row[j * 3 + c] as number);
        on += bone * ((line[o + c] as number) - (row[j * 3 + c] as number));
        long += bone * bone;
      }
      const t = on / Math.max(long, 1e-12);
      const k = Math.max(0, Math.min(1, t));
      let d = 0;
      for (let c = 0; c < 3; c += 1) {
        const from = row[j * 3 + c] as number;
        d += ((line[o + c] as number) - from - ((row[j * 3 + 3 + c] as number) - from) * k) ** 2;
      }
      if (d >= far) continue;
      far = d;
      at = j === 0 && t < 0 ? -1 : j + Math.min(k, 0.999);
    }
    return [at, Math.sqrt(far)];
  };
  for (let k = 0; k * steps < tied.length; k += 1) {
    const [tip, far] = along(((k + 1) * steps - 1) * 3);
    if (tip < 0 || far > near) continue;
    for (let s = 0; s < steps; s += 1) tied[k * steps + s] = along((k * steps + s) * 3)[0];
  }
  return tied;
}

/**
 * How far each joint of a row has gone from where it was modelled, in the space of the head, for `HairMotion.tell`: sixteen numbers each, into `out`. `palette` is the skeleton's, as its skin is drawn with, `head` the joint the
 * hair grows on and `row` the joints it hangs by.
 */
export function tiedJoints(
  palette: ArrayLike<number>,
  head: number,
  row: ArrayLike<number>,
  out: Float32Array,
): Float32Array {
  const h = head * 16;
  const at = (c: number, r: number): number => palette[h + c * 4 + r] as number;
  /* The head undone: turned back, by what it is scaled by twice over, since that is in it once. */
  const size = at(0, 0) ** 2 + at(0, 1) ** 2 + at(0, 2) ** 2 || 1;
  for (let j = 0; j < row.length; j += 1) {
    const m = (row[j] as number) * 16;
    for (let c = 0; c < 4; c += 1) {
      const x = (palette[m + c * 4] as number) - (c === 3 ? at(3, 0) : 0);
      const y = (palette[m + c * 4 + 1] as number) - (c === 3 ? at(3, 1) : 0);
      const z = (palette[m + c * 4 + 2] as number) - (c === 3 ? at(3, 2) : 0);
      for (let r = 0; r < 3; r += 1)
        out[j * 16 + c * 4 + r] = (at(r, 0) * x + at(r, 1) * y + at(r, 2) * z) / size;
      out[j * 16 + c * 4 + 3] = c === 3 ? 1 : 0;
    }
  }
  return out;
}

/** The share of one place that goes by the joint before or after the one it hangs by, and which: halves where two of them meet, and none half way between. */
export function shared(
  x: number,
  joints: number,
  out: { by: number; other: number; share: number },
): void {
  const by = Math.min(joints - 1, Math.floor(x));
  const t = x - by;
  out.by = by;
  out.other = t < 0.5 ? by - 1 : Math.min(joints - 1, by + 1);
  out.share = Math.abs(t - 0.5);
}
