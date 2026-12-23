/**
 * What of a body can touch the ground: the outermost points of its own skin, so that whoever lies, sits or kneels rests on what they have
 * there, and one of a heavy build no higher or lower than one of a slight one.
 *
 * It is found once, when the body is made, and asked only of what is near the ground, so somebody who stands costs nothing. What it gives
 * up is what a body does under its own weight: skin that is pressed flat, which is a centimetre at a hip.
 */
import type { MeshData } from '@driftengine/drft';
import { JOINTS, indexOf } from './rig.ts';

export interface Support {
  /** How far the farthest point of each joint is from it. */
  readonly reach: Float32Array;
  /** Where the points of each joint begin, and after the last where they end. */
  readonly from: Uint16Array;
  /** The four joints that hold each point, and how much each does. */
  readonly joints: Uint8Array;
  readonly weights: Float32Array;
  /** Where each point is from each of the four, as the body was built: three numbers each. */
  readonly arms: Float32Array;
}

/** How many ways a joint's skin is looked at from. Between two of them a hip is some three millimetres farther out than the point that is kept. */
const WAYS = 64;
/** Spread evenly over a ball, one after another round it from the bottom up. */
const ways = Array.from({ length: WAYS }, (_, i) => {
  const y = ((i + 0.5) / WAYS) * 2 - 1;
  const across = Math.sqrt(1 - y * y);
  const turn = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(turn) * across, y, Math.sin(turn) * across] as const;
});
/** Feet have a sole of their own, which is what stands, and a hand that comes down is put there by whoever moves it: its fingers do not lift a body. */
const PLACED = /(Foot|Toe|Hand|Fingers)$/;

/** Which of the joints everybody has carries one of a real person's own: a finger's end its hand, an eye its head, and hair nobody. */
const carrierOf = (joint: number, names: readonly string[]): number => {
  if (joint < JOINTS.length) return joint;
  const name = names[joint] ?? 'hair';
  if (name.startsWith('hair')) return -1;
  if (/Eye|Lid/.test(name)) return indexOf('head');
  return indexOf(name.startsWith('left') ? 'leftHand' : 'rightHand');
};

export function supportOf(
  { positions, joints, weights }: MeshData,
  at: readonly (readonly [number, number, number])[],
  names: readonly string[] = JOINTS,
): Support | undefined {
  if (joints === undefined || weights === undefined) return undefined;
  const count = positions.length / 3;
  /* Whose each point is: the joint that holds most of it. */
  const own = new Int8Array(count).fill(-1);
  for (let v = 0; v < count; v += 1) {
    let most = 0;
    for (let k = v * 4; k < v * 4 + 4; k += 1) {
      const weight = weights[k] as number;
      if (weight <= most) continue;
      most = weight;
      own[v] = carrierOf(joints[k] as number, names);
    }
  }
  const far = new Float64Array(JOINTS.length * WAYS).fill(-Infinity);
  const which = new Int32Array(JOINTS.length * WAYS).fill(-1);
  for (let v = 0; v < count; v += 1) {
    const j = own[v] as number;
    if (j < 0 || PLACED.test(JOINTS[j] as string)) continue;
    const [px, py, pz] = at[j] as readonly [number, number, number];
    const x = (positions[v * 3] as number) - px;
    const y = (positions[v * 3 + 1] as number) - py;
    const z = (positions[v * 3 + 2] as number) - pz;
    for (let k = 0; k < WAYS; k += 1) {
      const [dx, dy, dz] = ways[k] as readonly [number, number, number];
      const d = x * dx + y * dy + z * dz;
      const place = j * WAYS + k;
      if (d <= (far[place] as number)) continue;
      far[place] = d;
      which[place] = v;
    }
  }
  const kept = JOINTS.map((_, j) =>
    [...new Set(which.subarray(j * WAYS, (j + 1) * WAYS))].filter((v) => v >= 0),
  );
  const points = kept.flat();
  const made = {
    reach: new Float32Array(JOINTS.length),
    from: new Uint16Array(JOINTS.length + 1),
    joints: new Uint8Array(points.length * 4),
    weights: new Float32Array(points.length * 4),
    arms: new Float32Array(points.length * 12),
  };
  kept.forEach((those, j) => {
    made.from[j + 1] = (made.from[j] as number) + those.length;
    const [px, py, pz] = at[j] as readonly [number, number, number];
    for (const v of those)
      made.reach[j] = Math.max(
        made.reach[j] as number,
        Math.hypot(
          (positions[v * 3] as number) - px,
          (positions[v * 3 + 1] as number) - py,
          (positions[v * 3 + 2] as number) - pz,
        ),
      );
  });
  points.forEach((v, i) => {
    for (let k = 0; k < 4; k += 1) {
      const by = carrierOf(joints[v * 4 + k] as number, names);
      const held = by < 0 ? (own[v] as number) : by;
      made.joints[i * 4 + k] = held;
      made.weights[i * 4 + k] = weights[v * 4 + k] as number;
      for (let c = 0; c < 3; c += 1)
        made.arms[i * 12 + k * 3 + c] =
          (positions[v * 3 + c] as number) - ((at[held] as readonly number[])[c] as number);
    }
  });
  return made;
}

/** The middle row of each joint's turn, which is what says how high a point of it is. */
const rows = new Float64Array(JOINTS.length * 3);

/**
 * How high the lowest of a posed body's skin is, its feet and hands left out, or `above` where all of it is higher than that. `at` and `turn` are
 * each joint's place and its turn from how it was built, three numbers and four.
 */
export function lowestSkin(
  { reach, from, joints, weights, arms }: Support,
  at: ArrayLike<number>,
  turn: ArrayLike<number>,
  above: number,
): number {
  let low = above;
  let isTurned = false;
  for (let j = 0; j < reach.length; j += 1) {
    if ((at[j * 3 + 1] as number) - (reach[j] as number) >= low) continue;
    if (!isTurned) {
      isTurned = true;
      for (let i = 0; i < reach.length; i += 1) {
        const x = turn[i * 4] as number;
        const y = turn[i * 4 + 1] as number;
        const z = turn[i * 4 + 2] as number;
        const w = turn[i * 4 + 3] as number;
        rows[i * 3] = 2 * (x * y + w * z);
        rows[i * 3 + 1] = 1 - 2 * (x * x + z * z);
        rows[i * 3 + 2] = 2 * (y * z - w * x);
      }
    }
    const end = from[j + 1] as number;
    for (let i = from[j] as number; i < end; i += 1) {
      let height = 0;
      for (let k = 0; k < 4; k += 1) {
        const weight = weights[i * 4 + k] as number;
        if (weight === 0) continue;
        const by = joints[i * 4 + k] as number;
        const arm = i * 12 + k * 3;
        height +=
          weight *
          ((at[by * 3 + 1] as number) +
            (rows[by * 3] as number) * (arms[arm] as number) +
            (rows[by * 3 + 1] as number) * (arms[arm + 1] as number) +
            (rows[by * 3 + 2] as number) * (arms[arm + 2] as number));
      }
      if (height < low) low = height;
    }
  }
  return low;
}
