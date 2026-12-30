/**
 * How much of all that is round a place is a surface seen from behind: 1 inside of something closed, nought outside of it, and near enough to either where it has holes.
 *
 * Six ways out are quick to ask and three of them may go through holes: under a vest whose armholes let the light in, over trousers that are open at the waist, a chest was in the air. This looks every way at once, so a hole counts for as much as is seen through it. It costs a sum over everything there is, which is why only those places are asked it that six ways cannot agree on.
 *
 * Far off faces are taken together, as one that looks where all of them do on the whole, and near ones each by itself. What would make it wrong is a surface whose two sides are both in it, which is nothing on the whole: those are left out before (`linedBy`).
 */

/** Faces are taken together by boxes of this size, in metres, and as one from so many times that away. */
const BOX = 0.04;
const FAR = 2.5;

/** Asks how much of what is round a place it is behind. Faces with a 1 in `leaves` are not there. */
export function windingOf(
  corners: Float64Array,
  normals: Float64Array,
  leaves: Uint8Array,
): (x: number, y: number, z: number) => number {
  const boxes = new Map<string, number[]>();
  for (let t = 0; t < leaves.length; t += 1) {
    if (leaves[t] === 1) continue;
    const key = [0, 1, 2].map((c) => Math.floor((corners[t * 9 + c] as number) / BOX)).join();
    const box = boxes.get(key);
    if (box === undefined) boxes.set(key, [t]);
    else box.push(t);
  }
  /* Of each box where it is, and which way it looks by how much of it there is. */
  const all = [...boxes.values()];
  const sums = new Float64Array(all.length * 6);
  all.forEach((faces, i) => {
    let whole = 0;
    for (const t of faces) {
      const area = areaOf(corners, t);
      whole += area;
      for (let c = 0; c < 3; c += 1) {
        const middle =
          ((corners[t * 9 + c] as number) +
            (corners[t * 9 + 3 + c] as number) +
            (corners[t * 9 + 6 + c] as number)) /
          3;
        sums[i * 6 + c]! += middle * area;
        sums[i * 6 + 3 + c]! += (normals[t * 3 + c] as number) * area;
      }
    }
    for (let c = 0; c < 3; c += 1) sums[i * 6 + c]! /= whole || 1;
  });
  const near = (BOX * FAR) ** 2;
  return (x, y, z) => {
    let sum = 0;
    for (let i = 0; i < all.length; i += 1) {
      const o = i * 6;
      const [dx, dy, dz] = [sums[o]! - x, sums[o + 1]! - y, sums[o + 2]! - z];
      const far = dx * dx + dy * dy + dz * dz;
      if (far > near)
        sum += (sums[o + 3]! * dx + sums[o + 4]! * dy + sums[o + 5]! * dz) / (far * Math.sqrt(far));
      else for (const t of all[i] as number[]) sum += seenFrom(corners, t * 9, x, y, z);
    }
    return sum / (4 * Math.PI);
  };
}

function areaOf(q: Float64Array, t: number): number {
  const o = t * 9;
  const [ux, uy, uz] = [q[o + 3]! - q[o]!, q[o + 4]! - q[o + 1]!, q[o + 5]! - q[o + 2]!];
  const [vx, vy, vz] = [q[o + 6]! - q[o]!, q[o + 7]! - q[o + 1]!, q[o + 8]! - q[o + 2]!];
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
}

/** How much of all that is round a place one face takes, of 4 pi: more than nought where it is seen from behind. */
function seenFrom(q: Float64Array, o: number, x: number, y: number, z: number): number {
  const [ax, ay, az] = [q[o]! - x, q[o + 1]! - y, q[o + 2]! - z];
  const [bx, by, bz] = [q[o + 3]! - x, q[o + 4]! - y, q[o + 5]! - z];
  const [cx, cy, cz] = [q[o + 6]! - x, q[o + 7]! - y, q[o + 8]! - z];
  const a = Math.sqrt(ax * ax + ay * ay + az * az);
  const b = Math.sqrt(bx * bx + by * by + bz * bz);
  const c = Math.sqrt(cx * cx + cy * cy + cz * cz);
  const volume = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  const under =
    a * b * c +
    (ax * bx + ay * by + az * bz) * c +
    (bx * cx + by * cy + bz * cz) * a +
    (cx * ax + cy * ay + cz * az) * b;
  return 2 * Math.atan2(volume, under);
}
