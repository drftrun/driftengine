/**
 * A sweater as a net of triangles on somebody who holds their arms a little out: closed all round, with two sleeves and a neck.
 *
 * A garment out of a modelling program comes as such a net, or as a mesh to make a coarse one of. This one is worked out, so that the example needs no
 * file: rings from the hem to the armpits, a front and a back above them that meet over the shoulders, and at each side a hole that a sleeve goes
 * on from, ring after ring.
 */
import type { ClothMesh, Vec3 } from '@driftengine/core';

/** The joints of whoever wears it, and where they are as it is made: hips, chest, and a shoulder, an elbow and a wrist at each side. */
export const JOINT = { hips: 0, chest: 1, left: 2, leftFore: 3, right: 4, rightFore: 5 } as const;
/** How far under level the arms are held as it is made, in radians, and how long each half of one is. */
export const ARM_DOWN = 0.62;
export const UPPER = 0.28;
export const FORE = 0.25;
export const SHOULDER: Vec3 = [0.175, 1.42, 0];
export const alongArm = (side: number, far: number): Vec3 => [
  SHOULDER[0] * side + Math.cos(ARM_DOWN) * far * side,
  SHOULDER[1] - Math.sin(ARM_DOWN) * far,
  0,
];
export const REST: readonly Vec3[] = [
  [0, 0.95, 0],
  [0, 1.2, 0],
  alongArm(1, 0),
  alongArm(1, UPPER),
  alongArm(-1, 0),
  alongArm(-1, UPPER),
];

/** Points round the trunk, those of a side that a sleeve takes, rows under the armpits and over them, and rings of a sleeve. */
const ROUND = 32;
const SIDE = 2;
const UNDER = 13;
const OVER = 6;
const RINGS = 15;
const ARMPIT = 1.27;
const HEM = 0.8;
/** Metres of cloth to one of its picture: once round the trunk. A sleeve has one of its own, once round the arm. */
const PICTURE = 1.06;
type Uv = readonly [number, number];

/** Which piece of it a point is of, for what is kept out of what: the inside of a sleeve, and the side and the front of the trunk that it comes to, on the left and on the right. */
export const PIECE = { none: 0, leftSleeve: 1, leftSide: 2, rightSleeve: 3, rightSide: 4 } as const;

export interface Knit extends ClothMesh {
  /** Two joints and their weights a point, as eight floats of influences would have them. */
  readonly joints: Float32Array;
  readonly weights: Float32Array;
  readonly pieces: Uint8Array;
  /** Where each point is in the garment's own picture, two floats, and each corner of each triangle: a point on a seam of it is in two places. */
  readonly uvs: Float32Array;
  readonly cornerUvs: Float32Array;
  readonly isHeld: (point: number) => boolean;
}

export function knit(): Knit {
  const places: Vec3[] = [];
  const triangles: number[] = [];
  const uvs: Uv[] = [];
  const corners: Uv[] = [];
  const held = new Set<number>();
  const pieces: number[] = [];
  const holds: [number, number, number][] = [];
  const point = (at: Vec3, uv: Uv, piece: number, by: [number, number, number]): number => {
    places.push(at);
    uvs.push(uv);
    pieces.push(piece);
    holds.push(by);
    return places.length - 1;
  };
  /** Four corners in order as two triangles, whichever way they face yet: see `facedOut`. */
  const patch = (at: readonly number[], uv: readonly Uv[]): void => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      triangles.push(at[k] ?? 0);
      corners.push(uv[k] ?? [0, 0]);
    }
  };
  /** So many metres of cloth are one of its picture, across and down. */
  const upTo = (y: number): number => (y - HEM) / PICTURE;
  /** What of the trunk a sleeve comes to: its side, and the front on that side for an arm that goes across it. */
  const sideOf = ([x, y, z]: Vec3): number =>
    y < ARMPIT - 0.24 || Math.abs(x) < 0.04 || (z < 0.05 && Math.abs(x) < 0.14)
      ? PIECE.none
      : x > 0
        ? PIECE.leftSide
        : PIECE.rightSide;
  const ofTrunk = (y: number): [number, number, number] => [
    JOINT.hips,
    JOINT.chest,
    smooth((y - 0.95) / 0.22),
  ];

  /* The trunk, from the armpits down: rings that are closed. */
  const around = (i: number): number => (i / ROUND) * Math.PI * 2;
  const wide = (y: number): number => 0.196 + 0.012 * smooth((1.05 - y) / 0.25);
  const rings = Array.from({ length: UNDER }, (_, r) => {
    const y = ARMPIT + ((HEM - ARMPIT) * r) / (UNDER - 1);
    return Array.from({ length: ROUND }, (_x, i) => {
      const x = Math.cos(around(i)) * wide(y);
      const at: Vec3 = [x, y, Math.sin(around(i)) * 0.142];
      return point(at, [i / ROUND, upTo(y)], sideOf(at), ofTrunk(y));
    });
  });
  for (let r = 0; r + 1 < UNDER; r += 1)
    for (let i = 0; i < ROUND; i += 1) {
      const next = (i + 1) % ROUND;
      const [over, below] = [rings[r] ?? [], rings[r + 1] ?? []];
      const [high, low] = [over[0], below[0]].map((p) => uvs[p ?? 0]?.[1] ?? 0) as [number, number];
      const [u, w] = [i / ROUND, (i + 1) / ROUND];
      patch(
        [over[i] ?? 0, over[next] ?? 0, below[next] ?? 0, below[i] ?? 0],
        [
          [u, high],
          [w, high],
          [w, low],
          [u, low],
        ],
      );
    }

  /* And over them a front and a back, which meet on the shoulders and not at the neck. */
  const half = ROUND / 2;
  const front = Array.from({ length: half - SIDE * 2 + 1 }, (_, c) => SIDE + c);
  const top = rings[0] as number[];
  const column = (isFront: boolean, c: number): number =>
    (isFront ? SIDE + c : ROUND - SIDE - c) / ROUND;
  const panel = (isFront: boolean, meets: readonly number[] | null): number[][] => {
    const rows = [front.map((i) => top[isFront ? i : (ROUND - i) % ROUND] as number)];
    for (let j = 1; j <= OVER; j += 1) {
      const t = j / OVER;
      rows.push(
        front.map((_, c) => {
          const [x, y, z] = places[rows[0]?.[c] ?? 0] as Vec3;
          const share = 1 - (2 * c) / (front.length - 1);
          const end = share * 0.18;
          const isNeck = Math.abs(end) < 0.08;
          if (j === OVER && !isNeck && meets !== null) return meets[c] as number;
          const high = isNeck ? (isFront ? 1.45 : 1.48) : 1.505 - Math.abs(end) * 0.14;
          const deep = isNeck ? (isFront ? 0.075 : -0.07) : 0;
          const at: Vec3 = [
            x + (end - x) * t,
            y + (high - y) * t,
            deep + (z - deep) * Math.sqrt(1 - t * t),
          ];
          const uv = [column(isFront, c), upTo(ARMPIT) + (t * 0.21) / PICTURE] as const;
          const i = point(at, uv, isFront ? sideOf(at) : PIECE.none, ofTrunk(at[1]));
          if (j >= OVER - 1) held.add(i);
          return i;
        }),
      );
    }
    for (let j = 0; j < OVER; j += 1)
      for (let c = 0; c + 1 < front.length; c += 1)
        patch(
          [
            rows[j]?.[c] ?? 0,
            rows[j]?.[c + 1] ?? 0,
            rows[j + 1]?.[c + 1] ?? 0,
            rows[j + 1]?.[c] ?? 0,
          ],
          (
            [
              [c, j],
              [c + 1, j],
              [c + 1, j + 1],
              [c, j + 1],
            ] as const
          ).map(([q, r]) => [column(isFront, q), upTo(ARMPIT) + ((r / OVER) * 0.21) / PICTURE]),
        );
    return rows;
  };
  const chest = panel(true, null);
  const back = panel(false, chest[OVER] as number[]);

  /* A sleeve begins at the hole between them: under the arm, up the front, over the shoulder and down the back. */
  for (const side of [1, -1] as const) {
    const c = side === 1 ? 0 : front.length - 1;
    const under = Array.from({ length: SIDE * 2 + 1 }, (_, k) => {
      const i = side === 1 ? k - SIDE : half + SIDE - k;
      return top[(i + ROUND) % ROUND] as number;
    });
    const loop = [
      ...under,
      ...Array.from({ length: OVER }, (_, j) => chest[j + 1]?.[c] ?? 0),
      ...Array.from({ length: OVER - 1 }, (_, j) => back[OVER - 1 - j]?.[c] ?? 0),
    ];
    const up: Vec3 = [Math.sin(ARM_DOWN) * side, Math.cos(ARM_DOWN), 0];
    /* The middle of what is under the arm is at the bottom of every ring, and the rest follow it at even steps. */
    const turn = (k: number): number => -Math.PI / 2 + ((k - SIDE) / loop.length) * Math.PI * 2;
    let was: readonly number[] = loop;
    let before = 0;
    for (let m = 1; m <= RINGS; m += 1) {
      const far = 0.075 + ((UPPER + FORE - 0.095) * m) / RINGS;
      const thick = 0.082 - 0.028 * smooth(far / (UPPER + FORE));
      const middle = alongArm(side, far);
      const ring = loop.map((_, k) => {
        const [high, ahead] = [Math.sin(turn(k)) * thick, Math.cos(turn(k)) * thick];
        const at: Vec3 = [middle[0] + up[0] * high, middle[1] + up[1] * high, middle[2] + ahead];
        /* All of it but the quarter that is up and behind, which never faces them. */
        const isInside = (high < 0.02 || ahead > 0.02) && far < UPPER * 0.95;
        const piece = !isInside ? PIECE.none : side === 1 ? PIECE.leftSleeve : PIECE.rightSleeve;
        const [arm, fore] =
          side === 1 ? [JOINT.left, JOINT.leftFore] : [JOINT.right, JOINT.rightFore];
        const by: [number, number, number] =
          far < 0.14
            ? [JOINT.chest, arm, smooth((far + 0.02) / 0.14)]
            : [arm, fore, smooth((far - UPPER + 0.05) / 0.1)];
        const i = point(at, [k / loop.length, far / PICTURE], piece, by);
        /* A cuff is knitted to stay where it is. */
        if (m === RINGS) held.add(i);
        return i;
      });
      ring.forEach((_, k) => {
        const next = (k + 1) % ring.length;
        const [u, w] = [k / loop.length, (k + 1) / loop.length];
        patch(
          [was[k] ?? 0, was[next] ?? 0, ring[next] ?? 0, ring[k] ?? 0],
          [
            [u, before],
            [w, before],
            [w, far / PICTURE],
            [u, far / PICTURE],
          ],
        );
      });
      before = far / PICTURE;
      was = ring;
    }
  }

  const positions = Float32Array.from(places.flat());
  const joints = new Float32Array(places.length * 4);
  const weights = new Float32Array(places.length * 4);
  const out = facedOut(places, triangles);
  /* The two corners that were turned are turned in the picture as well. */
  for (let t = 0; t < out.length; t += 3)
    if (out[t + 1] !== triangles[t + 1])
      [corners[t + 1], corners[t + 2]] = [corners[t + 2] as Uv, corners[t + 1] as Uv];
  holds.forEach(([a, b, much], i) => {
    joints.set([a, b], i * 4);
    weights.set([1 - much, much], i * 4);
  });
  return {
    positions,
    triangles: out,
    cornerUvs: Float32Array.from(corners.flat()),
    uvs: Float32Array.from(uvs.flat()),
    joints,
    weights,
    pieces: Uint8Array.from(pieces),
    isHeld: (i) => held.has(i),
  };
}

/**
 * Every triangle turned to face out, which is what a back stop and a piece kept out of another go by: each as the one beside it, whose shared edge runs the
 * other way, and the first as it has to be for all of them to hold air and not to be held by it.
 */
function facedOut(places: readonly Vec3[], triangles: readonly number[]): Uint32Array {
  const out = Uint32Array.from(triangles);
  const beside = new Map<string, number[]>();
  const edge = (a: number, b: number): string => `${Math.min(a, b)},${Math.max(a, b)}`;
  const three = (t: number): [number, number, number] => [
    out[t * 3] as number,
    out[t * 3 + 1] as number,
    out[t * 3 + 2] as number,
  ];
  const sides = (t: number): [number, number][] => {
    const [a, b, c] = three(t);
    return [
      [a, b],
      [b, c],
      [c, a],
    ];
  };
  const count = out.length / 3;
  for (let t = 0; t < count; t += 1)
    for (const [a, b] of sides(t)) beside.set(edge(a, b), [...(beside.get(edge(a, b)) ?? []), t]);
  const turn = (t: number): void => {
    const [, b, c] = three(t);
    out.set([c, b], t * 3 + 1);
  };
  const done = new Set([0]);
  for (const t of done)
    for (const [a, b] of sides(t))
      for (const other of beside.get(edge(a, b)) ?? []) {
        if (done.has(other)) continue;
        if (sides(other).some(([p, q]) => p === a && q === b)) turn(other);
        done.add(other);
      }
  let holds = 0;
  for (let t = 0; t < count; t += 1) {
    const [a, b, c] = three(t).map((i) => places[i] as Vec3) as [Vec3, Vec3, Vec3];
    const middle: Vec3 = [0, 1.2, 0];
    holds += dot(less(a, middle), cross(less(b, middle), less(c, middle)));
  }
  if (holds < 0) for (let t = 0; t < count; t += 1) turn(t);
  return out;
}

const smooth = (x: number): number => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
