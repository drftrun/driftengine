/**
 * Where to stand to see what `worn` found. One responsibility: a place and a way to look for each fault, with nothing between the two.
 *
 * A picture of all of somebody from the side a fault was on had it under an arm, behind a knee or at its edge three times in sixteen. So it is looked at from near by, out from the cloth there, and where a limb is in the way
 * from as near to that as is free.
 *
 * What it gives up is all of them in the picture. What would make it wrong is a fault that is inside of them, which is seen from nowhere: that is looked at straight on.
 */
import { Skeleton, createPose, sampleHeld } from '@driftengine/animation';
import type { AnimationClip, DrftSkin, MeshData } from '@driftengine/drft';
import type { Pose } from '@driftengine/animation';
import { posedInto } from './worn.ts';
import type { WornFault, WornPart } from './worn.ts';

type V = readonly [number, number, number];
/** How far off it is looked at from, in metres, and how much of the way there has to be free: what is right at the place is the place. */
const AWAY = 0.62;
const FREE = 0.03;

export function sightOf(
  skin: DrftSkin,
  rest: Pose,
  parts: readonly WornPart[],
  clips: readonly AnimationClip[],
  { at, clip, seconds }: Pick<WornFault, 'at' | 'clip' | 'seconds'>,
): { readonly eye: V; readonly toward: V } {
  const skeleton = new Skeleton(skin.joints, skin.inverseBind);
  const pose = createPose(skin.joints.length);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  pose.scale.set(rest.scale);
  const played = clips.find(({ name }) => name === clip);
  if (played !== undefined) sampleHeld(played, seconds, pose);
  skeleton.applyPose(pose);
  /* The corner that lay there as they were built. */
  let [least, whose, corner] = [Infinity, 0, 0];
  parts.forEach(({ mesh: { positions: p } }, i) => {
    for (let v = 0; v < p.length; v += 3) {
      const far = (p[v]! - at[0]) ** 2 + (p[v + 1]! - at[1]) ** 2 + (p[v + 2]! - at[2]) ** 2;
      if (far < least) [least, whose, corner] = [far, i, v];
    }
  });
  const now = parts.map(({ mesh }) => {
    const out = new Float32Array(mesh.positions.length);
    posedInto(mesh, skeleton.palette, out);
    return { mesh, out };
  });
  const here = now[whose]!;
  const toward = [0, 1, 2].map((c) => here.out[corner + c]!) as unknown as V;
  const out = faces(here.mesh, here.out, corner / 3);
  const ways = around(out);
  /* Over the floor they stand on: from under it there is nothing to see, and a foot was photographed from there. */
  const floor = parts.reduce((low, { mesh: { positions: p } }) => {
    for (let v = 1; v < p.length; v += 3) low = Math.min(low, p[v]!);
    return low;
  }, Infinity);
  const over = ways.filter((way) => toward[1] + way[1] * AWAY > floor + 0.05);
  const free = over.find((way) => !now.some((one) => isBetween(one.mesh, one.out, toward, way)));
  const way = free ?? over[0] ?? out;
  return { eye: [0, 1, 2].map((c) => toward[c]! + way[c]! * AWAY) as unknown as V, toward };
}

/** Which way a corner looks, by the triangles at it as they are now. */
function faces({ indices, positions }: MeshData, now: Float32Array, corner: number): V {
  const at = (v: number): V => [positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!];
  const own = at(corner);
  const sum = [0, 0, 0];
  for (let i = 0; i < indices.length; i += 3) {
    /* By where it is: two corners in one place are two where a seam is. */
    if (![0, 1, 2].some((k) => at(indices[i + k]!).every((x, c) => Math.abs(x - own[c]!) < 1e-6)))
      continue;
    const [a, b, d] = [0, 1, 2].map((k) => indices[i + k]! * 3) as [number, number, number];
    const [e, f] = [b, d].map((q) => [0, 1, 2].map((c) => now[q + c]! - now[a + c]!)) as [
      number[],
      number[],
    ];
    sum[0]! += e[1]! * f[2]! - e[2]! * f[1]!;
    sum[1]! += e[2]! * f[0]! - e[0]! * f[2]!;
    sum[2]! += e[0]! * f[1]! - e[1]! * f[0]!;
  }
  return unit(sum[0]!, sum[1]!, sum[2]!);
}
function unit(x: number, y: number, z: number): V {
  const long = Math.hypot(x, y, z);
  return long < 1e-12 ? [0, 0, 1] : [x / long, y / long, z / long];
}
/** Ways to look from, that one first and then all others by how near to it they are. None from under the floor. */
function around(out: V): readonly V[] {
  const all: V[] = [];
  for (let up = -20; up <= 75; up += 19)
    for (let turn = 0; turn < 360; turn += 24) {
      const [a, b] = [(up * Math.PI) / 180, (turn * Math.PI) / 180];
      all.push([Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]);
    }
  const like = (v: V): number => v[0] * out[0] + v[1] * out[1] + v[2] * out[2];
  return [...(out[1] > -0.4 ? [out] : []), ...all.sort((a, b) => like(b) - like(a))];
}
/** Whether anything of a mesh is on the way from a place to where it is looked at from. */
function isBetween({ indices }: MeshData, p: Float32Array, from: V, way: V): boolean {
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, d] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const [ex, ey, ez] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const [fx, fy, fz] = [p[d]! - p[a]!, p[d + 1]! - p[a + 1]!, p[d + 2]! - p[a + 2]!];
    const [hx, hy, hz] = [
      way[1] * fz - way[2] * fy,
      way[2] * fx - way[0] * fz,
      way[0] * fy - way[1] * fx,
    ];
    const det = ex * hx + ey * hy + ez * hz;
    if (Math.abs(det) < 1e-14) continue;
    const [sx, sy, sz] = [from[0] - p[a]!, from[1] - p[a + 1]!, from[2] - p[a + 2]!];
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) continue;
    const [qx, qy, qz] = [sy * ez - sz * ey, sz * ex - sx * ez, sx * ey - sy * ex];
    const v = (way[0] * qx + way[1] * qy + way[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const far = (fx * qx + fy * qy + fz * qz) / det;
    if (far > FREE && far < AWAY) return true;
  }
  return false;
}
