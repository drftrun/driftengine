/**
 * How much each bone moves each point of a skin, changed by a brush: four bones a point, their shares always adding to one.
 *
 * Four rather than the eight a file may carry, because a brush gives one bone more and the rest less, and a point moved by
 * eight is a point nobody painted. A file of eight is folded to its four heaviest before it is painted, which is what an
 * exporter does for a device that takes four; what that gives up is the lightest four shares, each of them small.
 */

/** A skin's influences as they are painted: four joints and four shares a point. */
export interface Influences {
  readonly joints: Float32Array;
  readonly weights: Float32Array;
}

/** A mesh's influences as four a point: its own, or its eight folded to the heaviest four and shared out again. */
export function fourOf(
  joints: Float32Array,
  weights: Float32Array,
  joints2?: Float32Array,
  weights2?: Float32Array,
): Influences {
  const points = joints.length / 4;
  const outJoints = new Float32Array(points * 4);
  const outWeights = new Float32Array(points * 4);
  const pairs: [number, number][] = [];
  for (let v = 0; v < points; v += 1) {
    pairs.length = 0;
    for (let k = 0; k < 4; k += 1) {
      pairs.push([joints[v * 4 + k] as number, weights[v * 4 + k] as number]);
      if (joints2 !== undefined && weights2 !== undefined)
        pairs.push([joints2[v * 4 + k] as number, weights2[v * 4 + k] as number]);
    }
    pairs.sort((a, b) => b[1] - a[1]);
    const sum = pairs.slice(0, 4).reduce((total, [, w]) => total + w, 0);
    for (let k = 0; k < 4; k += 1) {
      const [joint, weight] = pairs[k] as [number, number];
      outJoints[v * 4 + k] = joint;
      outWeights[v * 4 + k] = sum > 0 ? weight / sum : k === 0 ? 1 : 0;
    }
  }
  return { joints: outJoints, weights: outWeights };
}

/** How much a bone moves a point. */
export function shareOf(skin: Influences, point: number, bone: number): number {
  let share = 0;
  for (let k = 0; k < 4; k += 1)
    if (skin.joints[point * 4 + k] === bone) share += skin.weights[point * 4 + k] as number;
  return share;
}

/**
 * Set a bone's share of a point, the other bones' shares made smaller or larger together so that they still add to one. A
 * bone that has no place at the point takes the place of the lightest. A point's last bone keeps it: a point moved by no
 * bone stays where it was bound while the body goes on without it.
 */
export function setShare(skin: Influences, point: number, bone: number, share: number): void {
  const { joints, weights } = skin;
  const at = point * 4;
  let slot = -1;
  for (let k = 0; k < 4; k += 1) if (joints[at + k] === bone) slot = k;
  const wanted = Math.min(1, Math.max(0, share));
  if (slot < 0) {
    if (wanted === 0) return;
    slot = 0;
    for (let k = 1; k < 4; k += 1)
      if ((weights[at + k] as number) < (weights[at + slot] as number)) slot = k;
    joints[at + slot] = bone;
    weights[at + slot] = 0;
  }
  let others = 0;
  for (let k = 0; k < 4; k += 1) if (k !== slot) others += weights[at + k] as number;
  /* Nothing else moves it: it cannot be given less, and there is no one to give the rest to. */
  if (others <= 0 && wanted < 1) {
    weights[at + slot] = 1;
    return;
  }
  const scale = others > 0 ? (1 - wanted) / others : 0;
  for (let k = 0; k < 4; k += 1)
    weights[at + k] = k === slot ? wanted : (weights[at + k] as number) * scale;
}

/** A brush's three ways: more of the bone, less of it, or each point brought toward the points around it. */
export type Brush = 'add' | 'take' | 'smooth';

/**
 * One touch of a brush on the points under it, each with how near the brush's middle it is, 1 there and 0 at its edge.
 *
 * Smoothing brings every bone's share of each point toward the mean of all of them, which is the points around it as the
 * screen sees them, and not the picked bone's alone: a point moved by one bone beside points moved by another has to be
 * given some of the other, which smoothing one share at a time could never do.
 */
export function brushOn(
  skin: Influences,
  points: readonly number[],
  nearness: readonly number[],
  bone: number,
  brush: Brush,
  strength: number,
): void {
  if (points.length === 0) return;
  if (brush === 'smooth') return smoothed(skin, points, nearness, strength);
  points.forEach((point, i) => {
    const amount = strength * (nearness[i] as number);
    const now = shareOf(skin, point, bone);
    setShare(skin, point, bone, brush === 'add' ? now + amount : now - amount);
  });
}

function smoothed(
  skin: Influences,
  points: readonly number[],
  nearness: readonly number[],
  strength: number,
): void {
  const { joints, weights } = skin;
  const mean = new Map<number, number>();
  for (const point of points)
    for (let k = 0; k < 4; k += 1) {
      const joint = joints[point * 4 + k] as number;
      mean.set(joint, (mean.get(joint) ?? 0) + (weights[point * 4 + k] as number) / points.length);
    }
  points.forEach((point, i) => {
    const amount = Math.min(1, strength * (nearness[i] as number));
    const blended = new Map<number, number>();
    for (const [joint, share] of mean) blended.set(joint, share * amount);
    for (let k = 0; k < 4; k += 1) {
      const joint = joints[point * 4 + k] as number;
      const own = (weights[point * 4 + k] as number) * (1 - amount);
      blended.set(joint, (blended.get(joint) ?? 0) + own);
    }
    const kept = [...blended].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = kept.reduce((sum, [, share]) => sum + share, 0);
    for (let k = 0; k < 4; k += 1) {
      const [joint, share] = kept[k] ?? [0, 0];
      joints[point * 4 + k] = joint;
      weights[point * 4 + k] = total > 0 ? share / total : k === 0 ? 1 : 0;
    }
  });
}
