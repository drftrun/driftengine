/**
 * The skirt of a coat that goes along with the legs, its front with the leg under it.
 *
 * It is made with a share of the hips all round, so that it does not go wide between two legs that are apart. Of its front that is wrong: it is open there,
 * and a knee that comes up in a guard, a run or a crouch was through it. So the farther to the front, the more a place of it goes with the thigh
 * that is behind it and the less with the hips.
 *
 * **But not so much that it stands off it.** A coat falls straight down from a belly, a hand's breadth before a thigh, and all of it that went with the thigh alone stood as far over the legs of whoever sat down: a board over
 * their lap, and their hands under it. What is left with the hips sinks as the leg comes up, so each place is left with as much as has it lie on the thigh when that is level, which follows from how far ahead
 * of it and how far under the hip it is.
 *
 * **What it gives up** is cloth: seen from the side a thigh that is right up has the coat drawn long from
 * its front to its back. A coat that is said to be of something hangs instead, and falls beside it.
 */

/** From how far under where it is held it goes with a leg altogether, in metres. */
const DOWN = 0.12;
/** From how far behind the middle of the hips to how far ahead of it that comes, in metres. */
const [BEHIND, AHEAD] = [-0.15, 0.1];
/** How far off a leg may be that a place goes with. */
const NEAR = 0.16;

/** How far over a thigh that is level it lies, in metres; and how far to a side and up and down a leg is looked for that is behind a place. */
const LIES = 0.014;
const [BESIDE, BELOW] = [0.03, 0.03];

type Numbers = { [i: number]: number };
export interface Followed {
  readonly points: Float32Array;
  /** Four joints and four weights of 255 a point, changed. */
  readonly joints: Numbers;
  readonly weights: Numbers;
  /** Which of it stays with the hips all the same: its belt. */
  readonly stays: (i: number) => boolean;
}
export interface Legs {
  readonly points: Float32Array;
  readonly joints: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
}

const smooth = (x: number): number => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** The joint of the hips, as everybody has it. */
const HIPS = 0;

/** `held` is where the skirt is held: the middle of the hips, and `turns` how high the joints are that a leg turns at. `asThigh` says which joint each goes with as part of a leg, a shin with its thigh, or -1. */
export function followLegs(
  coat: Followed,
  legs: readonly Legs[],
  held: readonly [number, number, number],
  turns: number,
  asThigh: (joint: number) => number,
): void {
  const near = legs.flatMap(({ points, joints, weights }) => {
    const out: { x: number; y: number; z: number; goes: Map<number, number> }[] = [];
    for (let i = 0; i < points.length / 3; i += 1) {
      const y = points[i * 3 + 1] as number;
      if (y > held[1] + 0.05 || y < held[1] - 0.62) continue;
      const goes = new Map<number, number>();
      for (let c = 0; c < 4; c += 1) {
        const w = weights[i * 4 + c] as number;
        const j = asThigh(joints[i * 4 + c] as number);
        if (w > 0 && j >= 0) goes.set(j, (goes.get(j) ?? 0) + w / 255);
      }
      out.push({ x: points[i * 3] as number, y, z: points[i * 3 + 2] as number, goes });
    }
    return out;
  });
  for (let i = 0; i < coat.points.length / 3; i += 1) {
    if (coat.stays(i)) continue;
    const [x, y, z] = [0, 1, 2].map((c) => coat.points[i * 3 + c] as number) as [
      number,
      number,
      number,
    ];
    const much = smooth((held[1] - y) / DOWN) * smooth((z - held[2] - BEHIND) / (AHEAD - BEHIND));
    if (much <= 0) continue;
    const goes = new Map<number, number>();
    let sum = 0;
    for (const one of near) {
      const far = (one.x - x) ** 2 + (one.y - y) ** 2 + (one.z - z) ** 2;
      if (far > NEAR * NEAR || one.x * x < 0) continue;
      const share = 1 / (far * far + 1e-8);
      sum += share;
      for (const [j, w] of one.goes) goes.set(j, (goes.get(j) ?? 0) + w * share);
    }
    if (sum === 0) continue;
    const all = new Map<number, number>();
    let whole = 0;
    for (const w of goes.values()) whole += w;
    for (const [j, w] of goes) all.set(j, (w / whole) * much);
    for (let c = 0; c < 4; c += 1) {
      const w = coat.weights[i * 4 + c] as number;
      if (w > 0) {
        const j = coat.joints[i * 4 + c] as number;
        all.set(j, (all.get(j) ?? 0) + (w / 255) * (1 - much));
      }
    }
    /* No more of it with the thigh than has it lie on that: see above. */
    let front = -Infinity;
    for (const one of near)
      if (Math.abs(one.x - x) < BESIDE && Math.abs(one.y - y) < BELOW)
        front = Math.max(front, one.z);
    const [down, ahead] = [turns - y, z - held[2]];
    const over = Math.max(0, front - held[2]) + LIES;
    if (down > 0 && ahead > over) {
      const thighs = [...all].filter(([j]) => j !== HIPS && asThigh(j) === j);
      const share = thighs.reduce((sum, [, w]) => sum + w, 0);
      const wanted = (over + down) / (ahead + down);
      if (share > wanted) {
        for (const [j, w] of thighs) all.set(j, (w * wanted) / share);
        all.set(HIPS, (all.get(HIPS) ?? 0) + share - wanted);
      }
    }
    const most = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = most.reduce((of, [, w]) => of + w, 0);
    let left = 255;
    for (let c = 0; c < 4; c += 1) {
      const [j, w] = most[c] ?? [0, 0];
      const now = c === Math.min(3, most.length - 1) ? left : Math.round((w / total) * 255);
      coat.joints[i * 4 + c] = j;
      coat.weights[i * 4 + c] = c < most.length ? now : 0;
      left -= c < most.length ? now : 0;
    }
  }
}
