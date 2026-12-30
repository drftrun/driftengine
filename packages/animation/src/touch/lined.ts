/**
 * Which faces of somebody dressed are the inside of a cloth: they look at the body, a millimetre or two under the side that is seen.
 *
 * Cloth is drawn from both sides, and so it is two faces that look away from each other. From within the body the one that looks at it is met first, and from the front, which is how a body is told from the air: **whoever wore two-sided clothes and had no skin under them was hollow**, ten litres of a hundred, and a hand went into them and nothing was said.
 *
 * So a face that has another behind it, looking the other way and no farther off than cloth is thick, is one of two; and of the two the one that looks away from the bone is the outside. Where the bone is, is told by the faces themselves: all of a sleeve looks away from one line or at it. A finger is as thin as a coat, and both of its sides look away from its own bone, so both stay.
 *
 * What it gives up is a thing worn loose that belongs to a bone it is not round, a scarf held by the head: which side of that is out is a guess. What would make it wrong is cloth thicker than `THICK`, whose sides are two surfaces to this.
 */

/** Two faces this far apart and less are the two sides of one cloth, in metres. */
export const THICK = 0.012;
/** And look away from each other by more than this, as the cosine of what is between them. */
const ALIKE = 0.6;
/** Fewer faces than this say nothing of where their bone is. */
const FEW = 12;

/** What is known of the faces of somebody dressed. */
export interface Lined {
  /** 1 for every face that is the inside of a cloth. */
  readonly inside: Uint8Array;
  /** Where the bone of each joint is, by the faces it holds. */
  readonly bones: ReadonlyMap<number, readonly [number, number, number]>;
  /** Whether a face is under something else that is worn, no farther off than that: ahead of it another is met from behind. */
  readonly isUnder: (face: number, far: number) => boolean;
}

/** Which faces are the inside of a cloth, and what else is asked of them. Three corners of three numbers for each face, which way it looks, and what holds it. */
export function linedBy(
  corners: Float64Array,
  normals: Float64Array,
  holder: readonly number[],
): Lined {
  const count = holder.length;
  const inside = new Uint8Array(count);
  const bones = bonesOf(corners, normals, holder);
  const near = nearOf(corners);
  const from = [0, 0, 0];
  for (let t = 0; t < count; t += 1) {
    const bone = bones.get(holder[t] as number);
    if (bone === undefined) continue;
    let looks = 0;
    for (let c = 0; c < 3; c += 1) {
      from[c] = middle(corners, t, c);
      looks += ((from[c] as number) - (bone[c] as number)) * (normals[t * 3 + c] as number);
    }
    /* Away from its bone: the side that is seen, or no cloth at all. */
    if (looks >= 0) continue;
    if (near(from, normals, t, -1, THICK)) inside[t] = 1;
  }
  const isUnder = (t: number, far: number): boolean => {
    for (let c = 0; c < 3; c += 1) from[c] = middle(corners, t, c);
    return near(from, normals, t, 1, far);
  };
  return { inside, bones, isUnder };
}

const middle = (corners: Float64Array, t: number, c: number): number =>
  ((corners[t * 9 + c] as number) +
    (corners[t * 9 + 3 + c] as number) +
    (corners[t * 9 + 6 + c] as number)) /
  3;

/** For everything that holds a face, the place the faces it holds look away from or at: where the lines along which they look come nearest to each other. */
function bonesOf(
  corners: Float64Array,
  normals: Float64Array,
  holder: readonly number[],
): Map<number, readonly [number, number, number]> {
  /* For each: how many, their middle, and what each says of the place: nothing along its own line, and all of it across. */
  const sums = new Map<number, Float64Array>();
  for (let t = 0; t < holder.length; t += 1) {
    const joint = holder[t] as number;
    let sum = sums.get(joint);
    if (sum === undefined) sums.set(joint, (sum = new Float64Array(13)));
    sum[0]! += 1;
    for (let r = 0; r < 3; r += 1) {
      sum[1 + r]! += middle(corners, t, r);
      for (let c = 0; c < 3; c += 1) {
        const across = (r === c ? 1 : 0) - normals[t * 3 + r]! * normals[t * 3 + c]!;
        /* The six of it that differ, and then what they come to. */
        if (c >= r) sum[4 + SIX[r * 3 + c]!]! += across;
        sum[10 + r]! += across * middle(corners, t, c);
      }
    }
  }
  const out = new Map<number, readonly [number, number, number]>();
  for (const [joint, s] of sums) {
    const n = s[0]!;
    if (n < FEW) continue;
    /* A little of their middle, for those that are flat and say nothing of how far off it is. */
    const own = n * 0.01;
    const [a, b, c, d, e, f] = [s[4]! + own, s[5]!, s[6]!, s[7]! + own, s[8]!, s[9]! + own];
    const [x, y, z] = [0, 1, 2].map((k) => s[10 + k]! + (own * s[1 + k]!) / n) as [
      number,
      number,
      number,
    ];
    const det = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d);
    out.set(joint, [
      (x * (d * f - e * e) + y * (c * e - b * f) + z * (b * e - c * d)) / det,
      (x * (c * e - b * f) + y * (a * f - c * c) + z * (b * c - a * e)) / det,
      (x * (b * e - c * d) + y * (b * c - a * e) + z * (a * d - b * b)) / det,
    ]);
  }
  return out;
}
const SIX = [0, 1, 2, 1, 3, 4, 2, 4, 5];

/** Asks whether from a face, ahead of it with `way` 1 or behind it with -1, another is met from behind no farther off than that. */
function nearOf(
  corners: Float64Array,
): (
  from: readonly number[],
  normals: Float64Array,
  face: number,
  way: 1 | -1,
  far: number,
) => boolean {
  /* Every face by the boxes it goes through, each as large as cloth is thick. */
  const boxes = new Map<number, number[]>();
  const key = (x: number, y: number, z: number): number =>
    x + 2048 + 4096 * (y + 2048 + 4096 * (z + 2048));
  const count = corners.length / 9;
  for (let t = 0; t < count; t += 1) {
    const [low, high] = [
      [0, 1, 2].map((c) =>
        Math.floor(
          Math.min(corners[t * 9 + c]!, corners[t * 9 + 3 + c]!, corners[t * 9 + 6 + c]!) / THICK,
        ),
      ),
      [0, 1, 2].map((c) =>
        Math.floor(
          Math.max(corners[t * 9 + c]!, corners[t * 9 + 3 + c]!, corners[t * 9 + 6 + c]!) / THICK,
        ),
      ),
    ] as [number[], number[]];
    for (let x = low[0]!; x <= high[0]!; x += 1)
      for (let y = low[1]!; y <= high[1]!; y += 1)
        for (let z = low[2]!; z <= high[2]!; z += 1) {
          const k = key(x, y, z);
          const box = boxes.get(k);
          if (box === undefined) boxes.set(k, [t]);
          else box.push(t);
        }
  }
  return (from, normals, face, way, far) => {
    const [nx, ny, nz] = [normals[face * 3]!, normals[face * 3 + 1]!, normals[face * 3 + 2]!];
    const [dx, dy, dz] = [nx * way, ny * way, nz * way];
    const steps = Math.ceil((far / THICK) * 2);
    let last = -1;
    for (let step = 0; step <= steps; step += 1) {
      const out = (far * step) / steps;
      const k = key(
        Math.floor((from[0]! + dx * out) / THICK),
        Math.floor((from[1]! + dy * out) / THICK),
        Math.floor((from[2]! + dz * out) / THICK),
      );
      if (k === last) continue;
      last = k;
      for (const t of boxes.get(k) ?? []) {
        if (t === face) continue;
        const same = normals[t * 3]! * nx + normals[t * 3 + 1]! * ny + normals[t * 3 + 2]! * nz;
        /* Behind it one that looks the other way, and ahead of it one that looks the same: both are met from behind. */
        if (same * way < ALIKE) continue;
        const at = along(corners, t, from, dx, dy, dz, normals);
        /* Two that lie in one place are a cloth without any thickness, and nothing is under what lies where it does. */
        if (at > (way < 0 ? -1e-4 : 1e-4) && at <= far) return true;
      }
    }
    return false;
  };
}

/** How far it is from a place to a face, that way, or not a number where the way goes past it. */
function along(
  corners: Float64Array,
  t: number,
  from: readonly number[],
  dx: number,
  dy: number,
  dz: number,
  normals: Float64Array,
): number {
  const o = t * 9;
  const [nx, ny, nz] = [normals[t * 3]!, normals[t * 3 + 1]!, normals[t * 3 + 2]!];
  const down = nx * dx + ny * dy + nz * dz;
  const far =
    ((corners[o]! - from[0]!) * nx +
      (corners[o + 1]! - from[1]!) * ny +
      (corners[o + 2]! - from[2]!) * nz) /
    down;
  const p = [from[0]! + dx * far, from[1]! + dy * far, from[2]! + dz * far];
  /* On the inner side of all three of its edges. */
  for (let k = 0; k < 3; k += 1) {
    const [a, b] = [o + k * 3, o + ((k + 1) % 3) * 3];
    const [ex, ey, ez] = [
      corners[b]! - corners[a]!,
      corners[b + 1]! - corners[a + 1]!,
      corners[b + 2]! - corners[a + 2]!,
    ];
    const [qx, qy, qz] = [p[0]! - corners[a]!, p[1]! - corners[a + 1]!, p[2]! - corners[a + 2]!];
    const side = (ey * qz - ez * qy) * nx + (ez * qx - ex * qz) * ny + (ex * qy - ey * qx) * nz;
    if (side < -1e-9) return Number.NaN;
  }
  return far;
}
