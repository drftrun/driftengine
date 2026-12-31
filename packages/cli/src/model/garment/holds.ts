/**
 * What bones a piece of cloth goes with, evened by how long its threads are. One responsibility: no two ends of a thread held so unlike each other that a limb which turns draws them apart farther than cloth goes.
 *
 * Cut from the skin a garment is held as the skin is, and drawn smooth it is not where the skin was: under an arm it is gathered to a tenth of its length, and half a millimetre whose ends go with the arm and with the ribs as much as two
 * centimetres of skin do was drawn out to thirteen when that arm came up. Splinters of it stood out of every armpit. So **what counts is how far a joint would draw both ends apart, for each metre there is between them**: what that joint moves of the one and
 * not of the other, times how far away it is. An elbow is near all of its own folds and may be as sharp as it is; a shoulder is a hand's breadth from the ribs and may not.
 *
 * What it gives up is that cloth goes with exactly the skin under it. What would make it wrong is a garment that has to be tight over a joint: a glove.
 */
import type { DrftSkin } from '@driftengine/drft';
import { besides } from './cut.ts';
import type { Sheet } from './cut.ts';

/** How far a joint that turns by a radian may draw a thread out, by its own length. */
const DRAWS = 1.2;
/** Threads shorter than this are held to be this long, in metres. */
const SHORT = 2e-4;
const ROUNDS = 100;
/** Less of a bone than this is none. */
const LITTLE = 1e-4;

/** Have every thread of it held alike enough, in place. */
export function evenlyHeld(
  sheet: Sheet,
  { joints, inverseBind }: DrftSkin,
  /** How much more than elsewhere a thread may be drawn out at a place: 1 is as anywhere. */
  more: (x: number, y: number, z: number) => number = () => 1,
): void {
  const { positions: p, held } = sheet;
  const count = held.length;
  /* Every bone that holds any of it, and every joint those hang from: what turns one turns all below it. */
  const bones = [...new Set(held.flatMap((own) => [...own.keys()]))];
  const chain = (joint: number): number[] => {
    const up: number[] = [];
    for (let j = joint; j >= 0; j = joints[j]?.parent ?? -1) up.push(j);
    return up;
  };
  const turns = [...new Set(bones.flatMap(chain))];
  const [b, t] = [bones.length, turns.length];
  const under = bones.map((bone) => chain(bone).map((j) => turns.indexOf(j)));
  let share = new Float64Array(count * b);
  let moved = new Float64Array(count * t);
  held.forEach((own, v) =>
    bones.forEach((bone, i) => {
      const w = own.get(bone) ?? 0;
      if (w === 0) return;
      share[v * b + i] = w;
      for (const k of under[i]!) moved[v * t + k]! += w;
    }),
  );
  /* How far each joint is from each corner, as they were built. */
  const heads = turns.map((j) => {
    const m = inverseBind.subarray(j * 16, j * 16 + 16);
    return [0, 1, 2].map(
      (r) => -(m[r * 4]! * m[12]! + m[r * 4 + 1]! * m[13]! + m[r * 4 + 2]! * m[14]!),
    );
  });
  const far = Float64Array.from({ length: count * t }, (_, i) => {
    const [v, head] = [Math.floor(i / t), heads[i % t]!];
    return Math.hypot(p[v * 3]! - head[0]!, p[v * 3 + 1]! - head[1]!, p[v * 3 + 2]! - head[2]!);
  });
  const near = besides(sheet);
  const long = near.map((all, v) =>
    all.map((w) =>
      Math.max(SHORT, Math.hypot(...[0, 1, 2].map((c) => p[v * 3 + c]! - p[w * 3 + c]!))),
    ),
  );
  const lets = Float64Array.from({ length: count }, (_, v) =>
    more(p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!),
  );
  /** Whether a thread from here is drawn out too far. */
  const isDrawn = (v: number, w: number, l: number): boolean => {
    let sum = 0;
    for (let k = 0; k < t; k += 1)
      sum += Math.abs(moved[v * t + k]! - moved[w * t + k]!) * far[v * t + k]!;
    return sum > DRAWS * l * lets[v]!;
  };
  for (let round = 0; round < ROUNDS; round += 1) {
    const at: number[] = [];
    for (let v = 0; v < count; v += 1)
      if (near[v]!.some((w, i) => isDrawn(v, w, long[v]![i]!) || isDrawn(w, v, long[v]![i]!)))
        at.push(v);
    if (at.length === 0) break;
    const [nextShare, nextMoved] = [share.slice(), moved.slice()];
    for (const v of at) {
      /* The nearer the more: what is gathered goes as one. */
      const by = long[v]!.map((l) => 1 / l);
      const all = by.reduce((sum, x) => sum + x, 0);
      const mix = (from: Float64Array, to: Float64Array, n: number): void => {
        for (let k = 0; k < n; k += 1) {
          let sum = from[v * n + k]! * all * 0.5;
          near[v]!.forEach((w, i) => (sum += from[w * n + k]! * by[i]!));
          to[v * n + k] = sum / (all * 1.5);
        }
      };
      mix(share, nextShare, b);
      mix(moved, nextMoved, t);
    }
    [share, moved] = [nextShare, nextMoved];
  }
  sheet.held = held.map((_, v) => {
    const own = new Map<number, number>();
    bones.forEach((bone, i) => {
      if (share[v * b + i]! > LITTLE) own.set(bone, share[v * b + i]!);
    });
    return own;
  });
}

/** A place on a piece of cloth: where it is, which way the cloth faces there, and what it is held by. */
export interface OnCloth {
  readonly at: readonly [number, number, number];
  readonly faces: readonly [number, number, number];
  readonly held: Map<number, number>;
}
/** The place on a piece of cloth that is nearest to another, or null where none of it is within `reach`: for what lies against it and has to go with it. */
export function nearestOn(
  { positions: p, normals: n, indices, held }: Sheet,
  reach: number,
): (x: number, y: number, z: number) => OnCloth | null {
  const cells = new Map<string, number[]>();
  const cellOf = (x: number): number => Math.floor(x / reach);
  for (let i = 0; i < indices.length; i += 3) {
    const three = [0, 1, 2].map((k) => indices[i + k]! * 3);
    const [low, high] = [Math.min, Math.max].map((pick) =>
      [0, 1, 2].map((c) => cellOf(pick(...three.map((v) => p[v + c]!)))),
    ) as [number[], number[]];
    for (let x = low[0]! - 1; x <= high[0]! + 1; x += 1)
      for (let y = low[1]! - 1; y <= high[1]! + 1; y += 1)
        for (let z = low[2]! - 1; z <= high[2]! + 1; z += 1) {
          const key = `${x},${y},${z}`;
          const own = cells.get(key);
          if (own === undefined) cells.set(key, [i]);
          else own.push(i);
        }
  }
  return (x, y, z) => {
    let least = reach * reach;
    let best: readonly [at: number, u: number, v: number] | null = null;
    for (const i of cells.get(`${cellOf(x)},${cellOf(y)},${cellOf(z)}`) ?? []) {
      const [a, b, c] = [0, 1, 2].map((k) => indices[i + k]! * 3) as [number, number, number];
      const [ex, ey, ez] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
      const [fx, fy, fz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
      const [qx, qy, qz] = [x - p[a]!, y - p[a + 1]!, z - p[a + 2]!];
      const [ee, ef, ff] = [
        ex * ex + ey * ey + ez * ez,
        ex * fx + ey * fy + ez * fz,
        fx * fx + fy * fy + fz * fz,
      ];
      const [qe, qf] = [qx * ex + qy * ey + qz * ez, qx * fx + qy * fy + qz * fz];
      const det = ee * ff - ef * ef;
      if (det < 1e-18) continue;
      /* Straight down onto it, and no farther than its edges. */
      let u = Math.max(0, (qe * ff - qf * ef) / det);
      let v = Math.max(0, (qf * ee - qe * ef) / det);
      const over = u + v;
      if (over > 1) [u, v] = [u / over, v / over];
      const far =
        (qx - ex * u - fx * v) ** 2 + (qy - ey * u - fy * v) ** 2 + (qz - ez * u - fz * v) ** 2;
      if (far < least) [least, best] = [far, [i, u, v]];
    }
    if (best === null) return null;
    const [i, u, v] = best;
    const shares = [1 - u - v, u, v];
    const three = [0, 1, 2].map((k) => indices[i + k]!);
    const mean = (of: readonly number[], c: number): number =>
      shares.reduce((sum, share, k) => sum + share * of[three[k]! * 3 + c]!, 0);
    const faces = [mean(n, 0), mean(n, 1), mean(n, 2)] as const;
    const long = Math.hypot(...faces) || 1;
    const own = new Map<number, number>();
    shares.forEach((share, k) => {
      if (share > 0)
        for (const [joint, w] of held[three[k]!]!)
          own.set(joint, (own.get(joint) ?? 0) + w * share);
    });
    return {
      at: [mean(p, 0), mean(p, 1), mean(p, 2)],
      faces: [faces[0] / long, faces[1] / long, faces[2] / long],
      held: own,
    };
  };
}
