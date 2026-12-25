/**
 * A body as it is asked how far some place is from it: in the pose its skeleton is in, by the grid it was made solid with where that tells, and by the
 * places on its outside where it does not. What `BodyTouch` and arms that are crossed go by.
 */
import type { BodySolid } from '@driftengine/drft';
import { mat4, quat, vec3 } from 'gl-matrix';

import { placedTurn } from '../ikMath.ts';
import type { Skeleton } from '../skeleton.ts';
import { FAR, PART, farInto } from './solid.ts';

export interface Points {
  readonly at: Float32Array;
  readonly joints: Uint16Array;
  readonly count: number;
}
/** A body to ask, and for each of its parts what takes a place in the model into how that part is at rest. */
export interface Ground {
  readonly solid: BodySolid;
  readonly into: readonly mat4[];
  /** What each part is within, at rest, six numbers each; where its joint is; and which part it hangs from. */
  readonly boxes: Float32Array;
  readonly places: Float32Array;
  readonly up: Int32Array;
}

/** What of a palm is farther from what it lies on than the grid tells is taken to be this far off it. */
export const BEYOND = 0.03;
const AROUND = new Uint8Array(256);
/** How near the joint between two parts a place still is of both, since each is told by the other's outside where they meet. */
const MEET = 0.1;

const FOUND = new Float64Array(5);
/** A place in one part, as that is at rest. */
const INSIDE = new Float64Array(3);
const LOCAL = vec3.create();
const PLACED = mat4.create();
/** One place told as each part is at rest. */
const TOLD = Array.from({ length: 256 }, () => vec3.create());
const FACING = Array.from({ length: 256 }, () => vec3.create());

/** Which of some parts a limb could be anywhere near, from the middle of it and how far it goes from there: two or three of them, and the rest are not asked. */
export function around(
  { into, boxes }: Ground,
  parts: Uint8Array,
  middle: vec3,
  reach: number,
): Uint8Array {
  for (let k = 0; k < into.length; k += 1) {
    AROUND[k] = 0;
    if (parts[k] !== 1) continue;
    vec3.transformMat4(LOCAL, middle, into[k] as mat4);
    let isNear = true;
    for (let c = 0; c < 3; c += 1) {
      const x = LOCAL[c] ?? 0;
      if (x + reach < (boxes[k * 6 + c] ?? 0) || x - reach > (boxes[k * 6 + 3 + c] ?? 0))
        isNear = false;
    }
    if (isNear) AROUND[k] = 1;
  }
  return AROUND;
}

/** Of every part that is asked, the one a place is deepest in or nearest to. The place is in the model as it is posed, and so is its way out. */
export function ask(ground: Ground, parts: Uint8Array, at: vec3, hit: Float64Array): boolean {
  const { solid, into, boxes, places, up } = ground;
  const x = at[0];
  const y = at[1];
  const z = at[2];
  let isAny = false;
  for (let k = 0; k < into.length; k += 1) {
    if (parts[k] !== 1) continue;
    const m = into[k] as mat4;
    const px = m[0] * x + m[4] * y + m[8] * z + m[12];
    const py = m[1] * x + m[5] * y + m[9] * z + m[13];
    const pz = m[2] * x + m[6] * y + m[10] * z + m[14];
    const b = k * 6;
    if (px < (boxes[b] ?? 0) || py < (boxes[b + 1] ?? 0) || pz < (boxes[b + 2] ?? 0)) continue;
    if (px > (boxes[b + 3] ?? 0) || py > (boxes[b + 4] ?? 0) || pz > (boxes[b + 5] ?? 0)) continue;
    INSIDE[0] = px;
    INSIDE[1] = py;
    INSIDE[2] = pz;
    if (!farInto(solid, INSIDE, FOUND)) continue;
    const joint = solid.joints[k] ?? -1;
    if (FOUND[PART] !== joint) {
      /* Of the part beside it, where the two of them meet: bent there, a place is outside of what either has for its own. */
      const other = solid.joints.indexOf(FOUND[PART] as number);
      const at_ = up[other] === k ? other : up[k] === other ? k : -1;
      if (at_ < 0) continue;
      const dx = px - (places[at_ * 3] ?? 0);
      const dy = py - (places[at_ * 3 + 1] ?? 0);
      const dz = pz - (places[at_ * 3 + 2] ?? 0);
      if (dx * dx + dy * dy + dz * dz > MEET * MEET) continue;
    }
    if (isAny && (FOUND[FAR] as number) >= (hit[FAR] as number)) continue;
    isAny = true;
    hit[FAR] = FOUND[FAR] as number;
    hit[PART] = joint;
    back(m, FOUND, hit);
  }
  return isAny;
}

/** How far the outside of somebody looks toward a palm that it is meant for, by its cosine. */
const FACES = 0.4;
/** The nearest place on some parts, from however far off, as `ask` tells it; of those that look toward `looks`, where that is told. Whether there is one. */
export function fromSkin(
  { solid, into }: Ground,
  parts: Uint8Array,
  at: vec3,
  hit: Float64Array,
  looks?: vec3,
): boolean {
  const { skin, skinPart } = solid;
  let near = Infinity;
  hit.fill(0);
  hit[FAR] = BEYOND;
  hit[PART] = -1;
  for (let k = 0; k < into.length; k += 1) {
    if (parts[k] !== 1) continue;
    const m = into[k] as mat4;
    vec3.transformMat4(LOCAL, at, m);
    const x = LOCAL[0];
    const y = LOCAL[1];
    const z = LOCAL[2];
    let nearest = -1;
    /* The way that is looked, as this part was at rest. */
    const lx = looks === undefined ? 0 : m[0] * looks[0] + m[4] * looks[1] + m[8] * looks[2];
    const ly = looks === undefined ? 0 : m[1] * looks[0] + m[5] * looks[1] + m[9] * looks[2];
    const lz = looks === undefined ? 0 : m[2] * looks[0] + m[6] * looks[1] + m[10] * looks[2];
    for (let i = 0; i < skinPart.length; i += 1) {
      if (skinPart[i] !== k) continue;
      if (
        looks !== undefined &&
        (skin[i * 6 + 3] as number) * lx +
          (skin[i * 6 + 4] as number) * ly +
          (skin[i * 6 + 5] as number) * lz >
          -FACES
      )
        continue;
      const dx = x - (skin[i * 6] as number);
      const dy = y - (skin[i * 6 + 1] as number);
      const dz = z - (skin[i * 6 + 2] as number);
      const d = dx * dx + dy * dy + dz * dz;
      if (d >= near) continue;
      near = d;
      nearest = i * 6;
    }
    if (nearest < 0) continue;
    const long = Math.sqrt(near) || 1;
    hit[FAR] = long;
    hit[PART] = solid.joints[k] ?? -1;
    FOUND[0] = (x - (skin[nearest] as number)) / long;
    FOUND[1] = (y - (skin[nearest + 1] as number)) / long;
    FOUND[2] = (z - (skin[nearest + 2] as number)) / long;
    back(m, FOUND, hit);
  }
  return near < Infinity;
}

/** A direction in how a part was at rest, as it is posed: turned back by what brought it there. The first three numbers of each. */
export function back(m: mat4, from: Float64Array, out: Float64Array): void {
  const x = from[0] as number;
  const y = from[1] as number;
  const z = from[2] as number;
  const ox = m[0] * x + m[1] * y + m[2] * z;
  const oy = m[4] * x + m[5] * y + m[6] * z;
  const oz = m[8] * x + m[9] * y + m[10] * z;
  const long = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
  out[0] = ox / long;
  out[1] = oy / long;
  out[2] = oz / long;
}

export function groundOf(solid: BodySolid, skeleton: Skeleton): Ground {
  const n = solid.joints.length;
  const boxes = new Float32Array(n * 6);
  for (let k = 0; k < n; k += 1)
    boxes.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], k * 6);
  const { cubes, cell, low, at, part } = solid;
  at.forEach((cube, i) => {
    if (cube < 0) return;
    const [cx, cy, cz] = [
      i % cubes[0],
      Math.floor(i / cubes[0]) % cubes[1],
      Math.floor(i / (cubes[0] * cubes[1])),
    ];
    for (let o = 0; o < 512; o += 1) {
      const k = part[cube * 512 + o] ?? 255;
      if (k === 255) continue;
      const p = [cx * 8 + (o & 7), cy * 8 + ((o >> 3) & 7), cz * 8 + (o >> 6)];
      for (let c = 0; c < 3; c += 1) {
        const x = (low[c] ?? 0) + (p[c] ?? 0) * cell;
        boxes[k * 6 + c] = Math.min(boxes[k * 6 + c] ?? 0, x);
        boxes[k * 6 + 3 + c] = Math.max(boxes[k * 6 + 3 + c] ?? 0, x + cell);
      }
    }
  });
  const up = Int32Array.from(solid.joints, (joint) => {
    for (
      let j = skeleton.joints[joint]?.parent ?? -1;
      j >= 0;
      j = skeleton.joints[j]?.parent ?? -1
    ) {
      const k = solid.joints.indexOf(j);
      if (k >= 0) return k;
    }
    return -1;
  });
  const places = new Float32Array(solid.joints.flatMap((joint) => [...boundAt(skeleton, joint)]));
  /* And round the joint of any two that meet, where either is asked for what is the other's. */
  up.forEach((from, k) => {
    for (const part of from < 0 ? [] : [k, from])
      for (let c = 0; c < 3; c += 1) {
        const x = places[k * 3 + c] ?? 0;
        boxes[part * 6 + c] = Math.min(boxes[part * 6 + c] ?? 0, x - MEET);
        boxes[part * 6 + 3 + c] = Math.max(boxes[part * 6 + 3 + c] ?? 0, x + MEET);
      }
  });
  return { solid, into: solid.joints.map(() => mat4.create()), boxes, places, up };
}

/** Where a joint was as the mesh was bound to it, and how it was turned. */
function boundOf(skeleton: Skeleton, joint: number): mat4 {
  const m = mat4.create();
  for (let i = 0; i < 16; i += 1) m[i] = skeleton.inverseBind[joint * 16 + i] ?? 0;
  return mat4.invert(m, m) ?? mat4.create();
}
export const boundAt = (skeleton: Skeleton, joint: number): vec3 =>
  mat4.getTranslation(vec3.create(), boundOf(skeleton, joint));
export const boundTurn = (skeleton: Skeleton, joint: number): quat => {
  const turn = mat4.getRotation(quat.create(), boundOf(skeleton, joint));
  return quat.normalize(turn, turn);
};

/**
 * The place on the outside of some parts that is nearest to one in the model, by its number, or −1 where they have none: of those that face `faces` by
 * more than so much, as a cosine, where that is told.
 */
export function nearSkin(
  { solid, into }: Ground,
  parts: Uint8Array,
  at: vec3,
  faces?: vec3,
  least = 0,
): number {
  const { skin, skinPart } = solid;
  let [near, nearest] = [Infinity, -1];
  for (let k = 0; k < into.length; k += 1) {
    if (parts[k] !== 1) continue;
    vec3.transformMat4(TOLD[k] as vec3, at, into[k] as mat4);
    if (faces === undefined) continue;
    vec3.copy(FACING[k] as vec3, faces);
    rotated(FACING[k] as vec3, into[k] as mat4, 0);
  }
  for (let i = 0; i < skinPart.length; i += 1) {
    const k = skinPart[i] as number;
    if (parts[k] !== 1) continue;
    const told = TOLD[k] as vec3;
    if (faces !== undefined) {
      const [x, y, z] = FACING[k] as vec3 as [number, number, number];
      const n = i * 6 + 3;
      if (x * (skin[n] ?? 0) + y * (skin[n + 1] ?? 0) + z * (skin[n + 2] ?? 0) < least) continue;
    }
    const dx = told[0] - (skin[i * 6] as number);
    const dy = told[1] - (skin[i * 6 + 1] as number);
    const dz = told[2] - (skin[i * 6 + 2] as number);
    const d = dx * dx + dy * dy + dz * dz;
    if (d < near) [near, nearest] = [d, i];
  }
  return nearest;
}

/** How a joint is turned in the model. */
export function turnIn(skeleton: Skeleton, joint: number, out: quat): quat {
  for (let i = 0; i < 16; i += 1) PLACED[i] = skeleton.world[joint * 16 + i] ?? 0;
  return placedTurn(out, PLACED);
}

export function rotated(v: vec3, m: ArrayLike<number>, o: number): void {
  const [x, y, z] = [v[0], v[1], v[2]];
  for (let c = 0; c < 3; c += 1)
    v[c] = (m[o + c] ?? 0) * x + (m[o + 4 + c] ?? 0) * y + (m[o + 8 + c] ?? 0) * z;
}

/** Places on what some joints hold, as far apart as so many of them are. */
export const pointsOf = (solid: BodySolid, joints: ReadonlySet<number>, most: number): Points =>
  spreadOut(
    solid,
    [...solid.skinPart.keys()].filter((i) =>
      joints.has(solid.joints[solid.skinPart[i] ?? 255] ?? -1),
    ),
    most,
  );

/** So many of some places, each as far as there is from those before it. */
export function spreadOut(solid: BodySolid, mine: readonly number[], most: number): Points {
  const far = new Float64Array(mine.length).fill(Infinity);
  const taken: number[] = [];
  for (let next = 0; taken.length < Math.min(most, mine.length);) {
    taken.push(mine[next] as number);
    const o = (mine[next] as number) * 6;
    let best = -1;
    mine.forEach((i, k) => {
      const d = [0, 1, 2].reduce(
        (sum, c) => sum + ((solid.skin[i * 6 + c] ?? 0) - (solid.skin[o + c] ?? 0)) ** 2,
        0,
      );
      far[k] = Math.min(far[k] ?? 0, d);
      if ((far[k] ?? 0) > best) [best, next] = [far[k] ?? 0, k];
    });
  }
  return listed(solid, taken);
}

export const listed = (solid: BodySolid, which: readonly number[]): Points => ({
  at: new Float32Array(which.flatMap((i) => [...solid.skin.subarray(i * 6, i * 6 + 3)])),
  joints: Uint16Array.from(which, (i) => solid.joints[solid.skinPart[i] ?? 255] ?? 0),
  count: which.length,
});
