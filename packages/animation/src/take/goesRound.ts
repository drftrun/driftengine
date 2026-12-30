/** What goes round: where in a recording it does so best, how far off its end is, and making the two ends one. */
import type { Frames } from './frames.ts';

/**
 * The two pictures, `least` apart or more, at which somebody stands and moves most alike: told by where each joint is from the hips as
 * they are turned, and by where it is going. Of two that are as good the shorter, since what was asked for is one round.
 */
export function roundIn(
  frames: Frames,
  at: Float32Array,
  hips: number,
  looks: (f: number) => number,
  least: number,
): readonly [number, number] {
  const { count, joints, rate } = frames;
  if (count <= least + 1) return [0, count - 1];
  const wide = joints * 6;
  const rows = new Float32Array(count * wide);
  const seen = (f: number, j: number, yaw: number): readonly [number, number, number] => {
    const [o, h] = [(f * joints + j) * 3, (f * joints + hips) * 3];
    const [x, z] = [
      (at[o] as number) - (at[h] as number),
      (at[o + 2] as number) - (at[h + 2] as number),
    ];
    return [
      Math.cos(yaw) * x - Math.sin(yaw) * z,
      at[o + 1] as number,
      Math.sin(yaw) * x + Math.cos(yaw) * z,
    ];
  };
  for (let f = 0; f < count; f += 1) {
    const [before, after] = [Math.max(0, f - 1), Math.min(count - 1, f + 1)];
    for (let j = 0; j < joints; j += 1) {
      const o = f * wide + j * 6;
      rows.set(seen(f, j, looks(f)), o);
      const [a, b] = [seen(before, j, looks(before)), seen(after, j, looks(after))];
      /* A tenth of a second of where it goes counts as much as where it is. */
      for (let c = 0; c < 3; c += 1)
        rows[o + 3 + c] = ((((b[c] as number) - (a[c] as number)) * rate) / (after - before)) * 0.1;
    }
  }
  let best = Infinity;
  let found: readonly [number, number] = [0, count - 1];
  for (let a = 0; a < count - least; a += 1)
    for (let b = a + least; b < count; b += 1) {
      let sum = 0;
      for (let k = 0; k < wide; k += 1)
        sum += ((rows[a * wide + k] as number) - (rows[b * wide + k] as number)) ** 2;
      const cost = Math.sqrt(sum / joints) + ((b - a) / rate) * 0.004;
      if (cost < best) {
        best = cost;
        found = [a, b];
      }
    }
  return found;
}

/** How far the joint that is farthest off is from where it began, in metres. On the spot. */
export function seamOf({ count, joints }: Frames, at: Float32Array): number {
  let most = 0;
  for (let j = 0; j < joints; j += 1) {
    const [a, b] = [j * 3, ((count - 1) * joints + j) * 3];
    most = Math.max(
      most,
      Math.hypot(
        (at[a] as number) - (at[b] as number),
        (at[a + 1] as number) - (at[b + 1] as number),
        (at[a + 2] as number) - (at[b + 2] as number),
      ),
    );
  }
  return most;
}

/**
 * Its last picture is its first: each end goes half the way to the other, and what it goes is spread over a quarter of a second, or a
 * quarter of all of it where that is less, so that nothing in the middle is touched. On the spot.
 */
export function closed(frames: Frames): void {
  const { count, joints, rate, turns, moves } = frames;
  const wide = Math.max(1, Math.min(Math.round(rate * 0.25), Math.floor(count / 4)));
  const share = (k: number): number => {
    const t = Math.max(0, 1 - k / wide);
    return 0.5 * t * t * (3 - 2 * t);
  };
  const end = (count - 1) * joints;
  for (let j = 0; j < joints; j += 1) {
    const off = [0, 1, 2].map(
      (c) => (moves[(end + j) * 3 + c] as number) - (moves[j * 3 + c] as number),
    );
    let dot = 0;
    for (let c = 0; c < 4; c += 1)
      dot += (turns[(end + j) * 4 + c] as number) * (turns[j * 4 + c] as number);
    const way = dot < 0 ? -1 : 1;
    const [first, last] = [
      turns.slice(j * 4, j * 4 + 4),
      turns.slice((end + j) * 4, (end + j) * 4 + 4).map((x) => x * way),
    ];
    /* From the first to the last, as a turn on top of whatever picture it is. */
    const from = times(last, undone(first));
    for (let k = 0; k <= wide; k += 1) {
      const s = share(k);
      for (const [f, sign] of [
        [k, 1],
        [count - 1 - k, -1],
      ] as const) {
        const o = f * joints + j;
        for (let c = 0; c < 3; c += 1)
          moves[o * 3 + c] = (moves[o * 3 + c] as number) + (off[c] as number) * s * sign;
        turns.set(times(part(from, s * sign), turns.slice(o * 4, o * 4 + 4)), o * 4);
      }
    }
  }
}

type Q = ArrayLike<number>;
const undone = (q: Q): number[] => [
  -(q[0] as number),
  -(q[1] as number),
  -(q[2] as number),
  q[3] as number,
];
function times(a: Q, b: Q): number[] {
  const [ax, ay, az, aw] = [a[0], a[1], a[2], a[3]] as [number, number, number, number];
  const [bx, by, bz, bw] = [b[0], b[1], b[2], b[3]] as [number, number, number, number];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}
/** So much of a turn, the short way. */
function part(q: Q, share: number): number[] {
  const w = q[3] as number;
  const way = w < 0 ? -1 : 1;
  const long = Math.hypot(q[0] as number, q[1] as number, q[2] as number);
  if (long < 1e-9) return [0, 0, 0, 1];
  const half = Math.atan2(long, w * way) * share;
  const by = (Math.sin(half) / long) * way;
  return [(q[0] as number) * by, (q[1] as number) * by, (q[2] as number) * by, Math.cos(half)];
}
