/**
 * A person's limb put where somebody drags it, and a head turned to look: new turns for the joints that move, said from
 * how the body was built, as an animation keeps them.
 *
 * Two bones reach as a person's arm or leg does: the elbow or the knee bends on the side it already bends to, and each
 * joint turns the least that brings its bone where it has to go, so nothing twists that was not twisted. What it gives up:
 * there are no limits, so a knee can be bent the wrong way if the target asks for it; the bend side is kept from the pose,
 * which is what a person animating expects.
 */
import { JOINTS, PARENT } from './rig.ts';
import type { Placed } from './posture.ts';

type Q = [number, number, number, number];
type V = [number, number, number];

const index = (name: string): number => (JOINTS as readonly string[]).indexOf(name);

const times = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const inverse = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const length = (a: V): number => Math.sqrt(dot(a, a));
const unit = (a: V): V => {
  const l = length(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const rotate = (q: Q, v: V): V => {
  const p = times(times(q, [v[0], v[1], v[2], 0]), inverse(q));
  return [p[0], p[1], p[2]];
};

/** The least turn that takes one direction to another. */
function between(from: V, to: V): Q {
  const a = unit(from);
  const b = unit(to);
  const d = dot(a, b);
  if (d < -0.999999) {
    /* Opposite: about any line across them. */
    const across = unit(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]));
    return [across[0], across[1], across[2], 0];
  }
  const c = cross(a, b);
  const q: Q = [c[0], c[1], c[2], 1 + d];
  const l = Math.hypot(...q);
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

const pointOf = (placed: Placed, j: number): V => [
  placed.at[j * 3] as number,
  placed.at[j * 3 + 1] as number,
  placed.at[j * 3 + 2] as number,
];
const turnOf = (placed: Placed, j: number): Q => [
  placed.turn[j * 4] as number,
  placed.turn[j * 4 + 1] as number,
  placed.turn[j * 4 + 2] as number,
  placed.turn[j * 4 + 3] as number,
];

/** A joint's own turn, from the turn its parent has in the body and the turn it should have there. */
const ownFrom = (placed: Placed, j: number, wanted: Q): Q => {
  const up = PARENT[j] as number;
  return up === -1 ? wanted : times(inverse(turnOf(placed, up)), wanted);
};

/**
 * The turns of a limb's two joints that bring the end of it to `target`, in the body's own space: what `own` holds of
 * them is replaced. A target too far is reached for in its direction. Answers whether it was reached.
 */
export function reach(
  placed: Placed,
  own: Q[],
  upper: string,
  lower: string,
  end: string,
  target: V,
): boolean {
  const [u, m, e] = [index(upper), index(lower), index(end)];
  const [pu, pm, pe] = [pointOf(placed, u), pointOf(placed, m), pointOf(placed, e)];
  const a = length(sub(pm, pu));
  const b = length(sub(pe, pm));
  const toward = sub(target, pu);
  const far = length(toward);
  const dir = unit(toward);
  const reached = far <= a + b && far >= Math.abs(a - b);
  const d = Math.max(Math.abs(a - b) + 1e-5, Math.min(a + b - 1e-5, far));
  /* The side the middle joint is bent to now, across the line from the top joint to the target. */
  const bent = sub(pm, pu);
  let side = sub(bent, [dir[0] * dot(bent, dir), dir[1] * dot(bent, dir), dir[2] * dot(bent, dir)]);
  if (length(side) < 1e-6) side = cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  side = unit(side);
  const cosA = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)));
  const sinA = Math.sqrt(1 - cosA * cosA);
  const mid: V = [
    pu[0] + dir[0] * a * cosA + side[0] * a * sinA,
    pu[1] + dir[1] * a * cosA + side[1] * a * sinA,
    pu[2] + dir[2] * a * cosA + side[2] * a * sinA,
  ];
  const tip: V = [pu[0] + dir[0] * d, pu[1] + dir[1] * d, pu[2] + dir[2] * d];
  const first = between(sub(pm, pu), sub(mid, pu));
  const upperTurn = times(first, turnOf(placed, u));
  /* The lower bone where the first turn carried it, and the least more that lays it on the line to the tip. */
  const second = between(rotate(first, sub(pe, pm)), sub(tip, mid));
  const lowerTurn = times(second, times(first, turnOf(placed, m)));
  own[u] = ownFrom(placed, u, upperTurn);
  own[m] = times(inverse(upperTurn), lowerTurn);
  return reached;
}

/** The turn of `bone` that points its front, +z as the body was built, at `target`: a head that looks. */
export function lookAt(placed: Placed, own: Q[], bone: string, target: V): void {
  const j = index(bone);
  const now = turnOf(placed, j);
  const front = rotate(now, [0, 0, 1]);
  own[j] = ownFrom(placed, j, times(between(front, sub(target, pointOf(placed, j))), now));
}

/** The limbs that reach, by the joint at their end: what a drag of it moves. */
export const LIMBS: Readonly<Record<string, readonly [upper: string, lower: string]>> = {
  leftHand: ['leftUpperArm', 'leftLowerArm'],
  rightHand: ['rightUpperArm', 'rightLowerArm'],
  leftFoot: ['leftUpperLeg', 'leftLowerLeg'],
  rightFoot: ['rightUpperLeg', 'rightLowerLeg'],
};

/** A pose of a person's turns, left for right: each bone's turn given to its other, mirrored across the body. */
export function mirroredTurns(
  turns: Readonly<Record<string, readonly [number, number, number]>>,
): Record<string, [number, number, number]> {
  const out: Record<string, [number, number, number]> = {};
  for (const [bone, [x, y, z]] of Object.entries(turns)) {
    const other = bone.startsWith('left')
      ? `right${bone.slice(4)}`
      : bone.startsWith('right')
        ? `left${bone.slice(5)}`
        : bone;
    /* Across the body is across x: a turn about x stays, and turns about y and z go the other way. */
    out[other] = [x, -y || 0, -z || 0];
  }
  return out;
}
