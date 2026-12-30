/** One of the people made here who walks up to a wall and goes on walking there, watched as they are drawn. A foot that a stride has in the wall is before it, and goes there as evenly as it would go on. */
import { FigureWatch, PersonBody, Skeleton, createPose } from '@driftengine/animation';
import type { WallAt } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { figureOf } from './figure.ts';
import { PERSON_PARTS, bodyLimits, restOfRig } from './limits.ts';
import { personLook } from './look.ts';
import { motionNamed } from './motions.ts';
import { playMotion } from './playMotion.ts';
import { createPlaced } from './posture.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';

const { rig, mesh } = figureOf(personLook({}));
const [bones, much] = [mesh.joints ?? [], mesh.weights ?? []];
const rest = restOfRig(rig);
const WALK = motionNamed('walk')?.seconds ?? 1;
const PACE = 1.25;
/** A wall across the way, three metres on, and turned so many degrees out of it. */
const FAR = 3;
const across = (degrees: number) => {
  const looks = [
    Math.sin((degrees * Math.PI) / 180),
    -Math.cos((degrees * Math.PI) / 180),
  ] as const;
  /** How far before it a place is, in metres. */
  const before = (x: number, z: number): number => x * looks[0] + (z - FAR) * looks[1];
  const wall: WallAt = (x, _y, z, dx, dz, far, out) => {
    const goes = -(dx * looks[0] + dz * looks[1]);
    const off = goes > 1e-6 ? before(x, z) / goes : Infinity;
    if (off > far) return Infinity;
    out.set(looks);
    return Math.max(0, off);
  };
  return { before, wall, looks };
};

/** Where on each foot of the mesh there is skin, by its joints: a tenth of it is enough. */
const soles = (['left', 'right'] as const).map((side) => {
  const joints = [indexOf(`${side}Foot`), indexOf(`${side}Toe`)];
  const all: number[] = [];
  for (let v = 0; v < mesh.positions.length / 3; v += 3)
    if (joints.includes(bones[v * 4] as number) && (much[v * 4] as number) > 0.6) all.push(v);
  return all;
});

/** Six seconds of somebody who walks at a wall and is stopped `off` before it, or goes along it by what is left of their way. How deep the worst of their feet was in it, in metres, and what is wrong with how they are drawn. */
function walksAt(degrees: number, off: number, told: boolean) {
  const { before, wall, looks } = across(degrees);
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const person = new PersonBody(skeleton, { person: PERSON_PARTS, rest, limits: bodyLimits(rig) });
  const watch = new FigureWatch(SKELETON_JOINTS, PERSON_PARTS, rest, {
    /* Taken aside at half their pace on legs that walk ahead they are over the forty-five there are by one, with no wall told as well. */
    lets: { floats: Infinity, leaps: 50 },
  });
  const placed = createPlaced(createPose(JOINTS.length));
  let [deep, clock, x, z, jolt] = [-1, 0, 0, 0, 0];
  const paths: number[][][] = [[], []];
  for (let f = 0; f < 360; f += 1) {
    /* As a walker is stopped, over some pictures, and taken along it by what is left of their way. */
    const into = -PACE * looks[1];
    const [stops, was] = [Math.max(0, into - Math.max(0, before(x, z) - off) * 6), [x, z]];
    x += (looks[0] * stops) / 60;
    z += (PACE + looks[1] * stops) / 60;
    clock += Math.hypot(x - (was[0] as number), z - (was[1] as number)) / PACE;
    playMotion(rig, 'walk', clock % WALK, placed);
    person.pose.translation.set(placed.pose.translation);
    person.pose.rotation.set(placed.pose.rotation);
    person.pose.scale.set(placed.pose.scale);
    const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1];
    person.show(at, 1 / 60, { stands: true, breathes: 0, ...(told ? { wall } : {}) });
    watch.see(person.pose, at, 1 / 60, { stands: true, told: placed.pose });
    soles.forEach((all, side) => {
      for (const v of all) {
        const [sx, , sz] = skinned(skeleton, v);
        deep = Math.max(deep, -before(sx + x, sz + z));
      }
      const o = indexOf(side === 0 ? 'leftToe' : 'rightToe') * 16 + 12;
      const path = paths[side] as number[][];
      path.push(
        [0, 1, 2].map((c) => (skeleton.world[o + c] as number) + (c === 2 ? z : c === 0 ? x : 0)),
      );
      const [a, b, c] = path.slice(-3) as [number[], number[], number[]];
      if (f > 30 && c !== undefined)
        jolt = Math.max(
          jolt,
          Math.hypot(...c.map((q, i) => q - 2 * (b[i] as number) + (a[i] as number))),
        );
    });
  }
  return { deep, jolt, says: watch.found().map(({ says }) => says) };
}
function skinned({ palette }: Skeleton, v: number): [number, number, number] {
  const p = [0, 1, 2].map((c) => mesh.positions[v * 3 + c] as number) as [number, number, number];
  const out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 4; i += 1) {
    const w = much[v * 4 + i] as number;
    const o = (bones[v * 4 + i] as number) * 16;
    for (let c = 0; c < 3; c += 1)
      out[c] =
        (out[c] as number) +
        w *
          ((palette[o + c] as number) * p[0] +
            (palette[o + 4 + c] as number) * p[1] +
            (palette[o + 8 + c] as number) * p[2] +
            (palette[o + 12 + c] as number));
  }
  return out;
}

describe('somebody who walks at a wall', () => {
  it.each([
    ['and stops there', 0, 0.3],
    ['that is thirty degrees out of their way, and goes along it', 30, 0.3],
    ['that is sixty degrees out of their way, and goes along it', 60, 0.3],
  ])('%s: HAS NO FOOT IN IT, and none that is stopped with a kick', (_, degrees, off) => {
    const without = walksAt(degrees, off, false);
    const is = walksAt(degrees, off, true);
    expect(without.deep).toBeGreaterThan(0.05);
    expect(is.deep).toBeLessThan(0);
    expect(is.says).toEqual([]);
  });

  it('AND ONE WHO TURNS ABOUT CLOSE TO IT PUTS THEIR FEET DOWN BESIDE IT, a hand from their hips to the wall', () => {
    const turns = (told: boolean): number => {
      const { before, wall } = across(0);
      const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
      const person = new PersonBody(skeleton, {
        person: PERSON_PARTS,
        rest,
        limits: bodyLimits(rig),
      });
      const placed = createPlaced(createPose(JOINTS.length));
      let deep = -1;
      for (let f = 0; f < 240; f += 1) {
        /* Half round and back, a quarter of a turn a second at the most, from facing away from it. */
        const yaw = Math.PI + (Math.PI / 2) * (1 - Math.cos((f / 120) * Math.PI));
        const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
        const z = FAR - 0.16;
        playMotion(rig, 'stand', f / 60, placed);
        person.pose.translation.set(placed.pose.translation);
        person.pose.rotation.set(placed.pose.rotation);
        person.pose.scale.set(placed.pose.scale);
        const at = [cos, 0, -sin, 0, 0, 1, 0, 0, sin, 0, cos, 0, 0, 0, z, 1];
        person.show(at, 1 / 60, { stands: true, breathes: 0, ...(told ? { wall } : {}) });
        for (const all of soles)
          for (const v of all) {
            const [x, , sz] = skinned(skeleton, v);
            deep = Math.max(deep, -before(0, z - sin * x + cos * sz));
          }
      }
      return deep;
    };
    const [without, is] = [turns(false), turns(true)];
    expect(without).toBeGreaterThan(0.1);
    expect(is).toBeLessThan(0);
  });
});
