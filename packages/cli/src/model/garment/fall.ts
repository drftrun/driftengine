/**
 * A garment let fall once on somebody who comes into a pose: heavy cloth, sewn a little larger than it lies, that hangs from its highest opening and stays out of the body.
 *
 * What it gives up is one layer lying on another, and the air: it is over a body and nothing else. **What would make it wrong** is a garment that nothing holds up, which would slip and is held here by whatever is highest of it.
 */
import { Skeleton, bindPose, farFrom } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { SkinnedCloth, clothNet } from '@driftengine/physics';
import type { ClothMaterial } from '@driftengine/physics';
import { rimsOf, unitAll } from './cut.ts';
import type { Net } from './net.ts';
import { smooth } from './sew.ts';

/** How it falls. */
export interface Falls {
  /** How whoever wears it stands as it falls. */
  readonly pose: Pose;
  readonly cloth: ClothMaterial;
  /** How much longer and wider it is cut than it lies: 0.05 is a twentieth. */
  readonly full: number;
  /** How much longer it is cut again along a sleeve or a leg, for each point of it as it lies: gathered over a cuff. None where left out. */
  readonly gathers?: (
    x: number,
    y: number,
    z: number,
  ) => { readonly much: number; readonly along: readonly [number, number, number] } | null;
  /** How long it falls once they stand like that, in seconds. */
  readonly seconds: number;
}

/** How far it may be from where the body has it, how near what holds it a point is held as well, and how much nearer to the skin than it was cut it comes, all in metres. */
const LOOSE = 0.035;
const HOLDS = 0.015;
const PRESSED = 0.003;
/** Farther off the skin than this it is not asked how far: it may not come nearer by as much. */
const REACH = 0.04;
/** And how far from what holds it, in metres, it is as loose as anywhere. */
const LETS_GO = 0.14;
/** How long they take to come into the pose, in seconds. */
const COMES = 0.6;

/** The four that hold a corner most, as a skinned mesh tells them. */
function holding(held: Net['held']): { joints: Float32Array; weights: Float32Array } {
  const [joints, weights] = [new Float32Array(held.length * 4), new Float32Array(held.length * 4)];
  held.forEach((own, v) => {
    const four = [...own].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = four.reduce((sum, [, w]) => sum + w, 0) || 1;
    four.forEach(([j, w], q) => {
      joints[v * 4 + q] = j;
      weights[v * 4 + q] = w / all;
    });
  });
  return { joints, weights };
}

/** Where it lies once it fell, and where the body alone would have it. */
export function fallen(
  net: Net,
  body: MeshData,
  skin: DrftSkin,
  { pose, cloth, full, seconds, gathers }: Falls,
): { readonly positions: Float32Array; readonly lay: Float32Array } {
  const { positions, normals, indices, held, count, cut, middles } = net;
  /* It hangs from the highest of its openings: a neck, or a waist. */
  const highest = rimsOf({ indices: Array.from(indices) })
    .map((ring) => ({
      ring,
      high: ring.reduce((sum, v) => sum + positions[v * 3 + 1]!, 0) / ring.length,
    }))
    .sort((a, b) => b.high - a.high)[0];
  const from = highest?.ring ?? [
    Array.from({ length: count }, (_, v) => v).reduce((a, b) =>
      positions[b * 3 + 1]! > positions[a * 3 + 1]! ? b : a,
    ),
  ];
  /* How far each point is from there, no farther than where it is let go of altogether. */
  const hangs = Float32Array.from({ length: count }, (_, v) => {
    let least = LETS_GO;
    for (const w of from)
      least = Math.min(
        least,
        Math.hypot(...[0, 1, 2].map((c) => positions[v * 3 + c]! - positions[w * 3 + c]!)),
      );
    return least;
  });
  /* Asked of the corners it was cut with, since a body has a hundred thousand triangles, and in between it is in between. */
  const far = farFrom(body, REACH);
  const off = new Float32Array(count);
  for (let v = 0; v < cut; v += 1)
    off[v] = Math.min(REACH, far(positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!));
  for (const middle of middles)
    for (const [key, v] of middle) {
      const [a, b] = key.split(',').map(Number) as [number, number];
      off[v] = (off[a]! + off[b]!) / 2;
    }
  const sheet = clothNet({ positions, triangles: indices }, cloth, {
    isHeld: (v) => hangs[v]! < HOLDS,
    /* What lies on a shoulder is borne by it and goes nowhere. */
    loose: (v) => LOOSE * (1 - 0.8 * smooth((normals[v * 3 + 1]! - 0.3) / 0.5)),
    lies: { positions, normals },
    ease: (v) => Math.max(0, off[v]! - PRESSED),
  });
  /* Larger than it lies, and no larger where it is held: gathered there, a shirt was a frock. */
  const { pairs, rest } = sheet.distance;
  const longer = rest.map((long, k) => {
    const free = (hangs[pairs[k * 2]!]! + hangs[pairs[k * 2 + 1]!]!) / 2;
    const is = 1 + full * smooth((free - HOLDS) / (LETS_GO - HOLDS));
    const [a, b] = [pairs[k * 2]! * 3, pairs[k * 2 + 1]! * 3];
    const more = gathers?.(positions[a]!, positions[a + 1]!, positions[a + 2]!);
    if (more === undefined || more === null) return long * is;
    /* Along the limb and not round it: a sleeve that is pushed up is as wide as it was. */
    const way = [0, 1, 2].map((c) => positions[b + c]! - positions[a + c]!);
    const on = way.reduce((sum, x, c) => sum + x * more.along[c]!, 0) / (Math.hypot(...way) || 1);
    return long * (is + more.much * on * on);
  });
  const { tethers } = sheet;
  const one = new SkinnedCloth({
    ...sheet,
    distance: { ...sheet.distance, rest: longer },
    tethers: { ...tethers, lengths: tethers.lengths.map((x) => x * (1 + full)) },
    ...holding(held),
    inverseBind: skin.inverseBind,
  });
  const skeleton = new Skeleton(skin.joints, skin.inverseBind);
  const [begins, now] = [
    bindPose(skin.joints, skin.inverseBind),
    bindPose(skin.joints, skin.inverseBind),
  ];
  const still = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const steps = Math.round((COMES + seconds) * 60);
  for (let step = 0; step <= steps; step += 1) {
    const t = Math.min(1, step / (COMES * 60));
    between(begins, pose, t * t * (3 - 2 * t), now);
    skeleton.applyPose(now);
    one.setPose(skeleton.world, still);
    if (step > 0) one.step();
  }
  return { positions: one.positions, lay: skinned(positions, holding(held), skeleton.palette) };
}

function between(a: Pose, b: Pose, t: number, out: Pose): void {
  for (const what of ['translation', 'scale'] as const)
    for (let i = 0; i < out[what].length; i += 1)
      out[what][i] = a[what][i]! + (b[what][i]! - a[what][i]!) * t;
  for (let i = 0; i < out.rotation.length; i += 4) {
    let same = 0;
    for (let c = 0; c < 4; c += 1) same += a.rotation[i + c]! * b.rotation[i + c]!;
    const sign = same < 0 ? -1 : 1;
    const q = [0, 1, 2, 3].map((c) => a.rotation[i + c]! * (1 - t) + b.rotation[i + c]! * sign * t);
    const long = Math.hypot(...q) || 1;
    for (let c = 0; c < 4; c += 1) out.rotation[i + c] = q[c]! / long;
  }
}

/** What each corner of something goes with, four bones and four more. */
interface Held {
  readonly joints: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
  readonly joints2?: ArrayLike<number> | undefined;
  readonly weights2?: ArrayLike<number> | undefined;
}
/** Places, or with `isWay` ways, as the bones have them. */
export function skinned(
  of: ArrayLike<number>,
  { joints, weights, joints2, weights2 }: Held,
  palette: Float32Array,
  isWay = false,
  wide = 3,
): Float32Array {
  const count = of.length / wide;
  const out = new Float32Array(count * 3);
  for (let v = 0; v < count; v += 1)
    for (let q = 0; q < (joints2 === undefined ? 4 : 8); q += 1) {
      const at = v * 4 + (q % 4);
      const w = (q < 4 ? weights : weights2)?.[at] ?? 0;
      if (w === 0) continue;
      const m = ((q < 4 ? joints : joints2)?.[at] ?? 0) * 16;
      for (let c = 0; c < 3; c += 1)
        out[v * 3 + c]! +=
          w *
          (palette[m + c]! * of[v * wide]! +
            palette[m + 4 + c]! * of[v * wide + 1]! +
            palette[m + 8 + c]! * of[v * wide + 2]! +
            (isWay ? 0 : palette[m + 12 + c]!));
    }
  if (isWay) unitAll(out);
  return out;
}
