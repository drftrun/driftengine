/** Hair as it is given: a few hundred locks, each one line with how wide it is, out of which every single hair is grown. */

/**
 * A cut, in the head's own space as its mesh is modelled.
 *
 * **Locks and not hairs**, because a cut is drawn, kept and moved as locks: six hundred lines are a few tens of kilobytes and a
 * few tenths of a millisecond to swing, and sixty thousand hairs are neither. What it gives up is a hair that goes its own way:
 * each is where its lock is, a little to one side.
 */
export interface HairLocks {
  /** Places along each lock's line, the same for all of them. Two at the least. */
  readonly steps: number;
  /** Where each place is: three numbers a place, a lock after a lock, from the root to the tip. In metres. */
  readonly line: Float32Array;
  /** Which way is out of the head at each place, in the same order: what a lock lies flat against. */
  readonly out: Float32Array;
  /** Two a lock: how wide it is at its root and at its tip, in metres. */
  readonly wide: Float32Array;
  /** One a lock: how much of the hair it has, beside the others. As much each where it is left out, by how wide each is. */
  readonly share?: Float32Array;
  /**
   * One a place: how freely it swings, from 0 for what stays on the head to 1 for what hangs. Left out, it is by how far along its
   * lock a place is and how long the lock: what is a few centimetres stands, and what is thirty hangs.
   */
  readonly free?: Float32Array;
}

/** How many locks there are. Throws in words where the arrays do not agree about it. */
export function countLocks(locks: HairLocks): number {
  const { steps, line, out, wide, share, free } = locks;
  if (!Number.isInteger(steps) || steps < 2)
    throw new Error(`hair: a lock has two places at the least, and ${steps} were said`);
  const count = line.length / (steps * 3);
  if (!Number.isInteger(count) || count < 1)
    throw new Error(
      `hair: ${line.length} numbers are no whole number of locks of ${steps} places, three numbers each`,
    );
  const wants = (name: string, array: Float32Array | undefined, size: number): void => {
    if (array !== undefined && array.length !== size)
      throw new Error(
        `hair: \`${name}\` has ${array.length} numbers, and ${count} locks need ${size}`,
      );
  };
  wants('out', out, line.length);
  wants('wide', wide, count * 2);
  wants('share', share, count);
  wants('free', free, count * steps);
  return count;
}

/** How long a lock is, along its line. */
export function lengthOfLock({ steps, line }: HairLocks, lock: number): number {
  let long = 0;
  for (let s = 1; s < steps; s += 1) {
    const o = (lock * steps + s) * 3;
    long += Math.sqrt(
      ((line[o] as number) - (line[o - 3] as number)) ** 2 +
        ((line[o + 1] as number) - (line[o - 2] as number)) ** 2 +
        ((line[o + 2] as number) - (line[o - 1] as number)) ** 2,
    );
  }
  return long;
}

/** Where locks are now, and which way is out of the head at each place of them: `HairLocks` as they were modelled, `HairMotion` as they hang. */
export interface HairShape {
  readonly line: Float32Array;
  readonly out: Float32Array;
}

/**
 * Which way is out of the head at each place of locks that have gone somewhere, into `into`: as it was modelled, turned by as much as the lock has turned
 * there.
 *
 * As it was modelled and no more, a lock blown straight out from the head runs along the way it lies flat against, which leaves it no side to be wide to.
 */
export function outOf(
  locks: HairLocks,
  line: Float32Array,
  into: Float32Array,
  /** Of these locks only, where the rest have gone nowhere. */
  only?: Uint32Array,
): void {
  const { steps, line: rest, out } = locks;
  const many = only === undefined ? line.length / 3 : only.length * steps;
  for (let q = 0; q < many; q += 1) {
    const s = q % steps;
    const i = only === undefined ? q : (only[(q - s) / steps] as number) * steps + s;
    const [a, b] = [(s === 0 ? i : i - 1) * 3, (s === steps - 1 ? i : i + 1) * 3];
    let x = (rest[b] as number) - (rest[a] as number);
    let y = (rest[b + 1] as number) - (rest[a + 1] as number);
    let z = (rest[b + 2] as number) - (rest[a + 2] as number);
    let u = (line[b] as number) - (line[a] as number);
    let v = (line[b + 1] as number) - (line[a + 1] as number);
    let w = (line[b + 2] as number) - (line[a + 2] as number);
    const l = 1 / (Math.sqrt((x * x + y * y + z * z) * (u * u + v * v + w * w)) || 1);
    /* The shortest turn from the one way to the other: about what is across both. */
    const cos = (x * u + y * v + z * w) * l;
    const px = (y * w - z * v) * l;
    const py = (z * u - x * w) * l;
    const pz = (x * v - y * u) * l;
    const o = i * 3;
    x = out[o] as number;
    y = out[o + 1] as number;
    z = out[o + 2] as number;
    /* Right round, there is no shortest way, and any side is as good as the one it has. */
    const k = 1 / Math.max(1 + cos, 0.02);
    u = py * z - pz * y;
    v = pz * x - px * z;
    w = px * y - py * x;
    into[o] = x + u + (py * w - pz * v) * k;
    into[o + 1] = y + v + (pz * u - px * w) * k;
    into[o + 2] = z + w + (px * v - py * u) * k;
  }
}

/** How freely each place swings, as said or as `HairLocks.free` has it where nobody did. */
export function freedomOf(locks: HairLocks): Float32Array {
  if (locks.free !== undefined) return locks.free;
  const count = countLocks(locks);
  const { steps } = locks;
  const free = new Float32Array(count * steps);
  for (let k = 0; k < count; k += 1) {
    /* Nothing under 4 cm hangs, and all of what is over 20 does. */
    const hangs = Math.min(1, Math.max(0, (lengthOfLock(locks, k) - 0.04) / 0.16));
    for (let s = 0; s < steps; s += 1) free[k * steps + s] = hangs * (s / (steps - 1));
  }
  return free;
}

/** The same, where every lock is to swing by so much at its tip at the least, and by less the nearer its root: most of a short lock stays with the head. */
export function atLeast(free: Float32Array, steps: number, swing: number): Float32Array {
  if (swing <= 0) return free;
  const most = Math.min(1, swing);
  return free.map((own, i) => Math.max(own, most * ((i % steps) / (steps - 1)) ** 1.5));
}
