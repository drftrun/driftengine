/**
 * Garments stepped together: a character's cloth as one set, posed one garment at a time and
 * stepped once a frame, with a cap on the steps a slow frame may ask for; the skirt of a coat made
 * out of where it lies and what it is made of; and what is round whoever wears it.
 *
 * A snippet, typechecked with the examples and quoted by the manual's cloth chapter.
 */
import { createSkinnedClothSet } from '@driftengine/core';
import type { RendererApi, SkinnedClothSet, SkinnedClothSolver } from '@driftengine/core';
import {
  CLOTHS,
  ClothObstacles,
  clothFitted,
  clothFloor,
  clothSheet,
  limbColliders,
  wornSheet,
} from '@driftengine/physics';
import type {
  ClothCollider,
  ClothGrid,
  LimbMesh,
  PhysicsWorld,
  SkinnedClothSetup,
} from '@driftengine/physics';

// #region set
/** Every garment of a character in one set, each held to two steps a frame. */
export function wardrobe(renderer: RendererApi, garments: readonly SkinnedClothSetup[]) {
  return createSkinnedClothSet(
    renderer,
    garments.map((setup) => ({ ...setup, parameters: { ...setup.parameters, maxSteps: 2 } })),
  );
}

/** Once a frame, before the draws: each garment's rig, then one step for all of them. */
export function stepWardrobe(
  set: SkinnedClothSet,
  globals: Float32Array,
  model: Float32Array,
  dt: number,
): void {
  for (let g = 0; g < set.particles.length; g += 1) set.setPose(g, globals, model);
  set.step(dt);
}
// #endregion

// #region floor
/** A garment and the floor whoever wears it may come to lie on. It goes last: the last collider has the last word. */
export function overFloor(setup: SkinnedClothSetup, height: number): SkinnedClothSetup {
  return { ...setup, colliders: [...(setup.colliders ?? []), clothFloor(height)] };
}
// #endregion

// #region coat
/** The skirt of a coat, out of where it lies on somebody as they were modelled, row by row from its seam to its hem. */
export function coatSkirt(
  grid: ClothGrid,
  body: LimbMesh,
  coat: LimbMesh,
  inverseBind: Float32Array,
  hips: number,
  legs: readonly [
    left: readonly [thigh: number, knee: number],
    right: readonly [thigh: number, knee: number],
  ],
): SkinnedClothSetup {
  const sheet = clothSheet(grid, CLOTHS.raincoat);
  /* What of them each point goes with: its seam as the coat it is laid in, its front with the thighs, its back with the hips. */
  const worn = wornSheet(sheet, {
    inverseBind,
    hips,
    thighs: [legs[0][0], legs[1][0]],
    garment: coat,
  });
  /* The legs as thick as they are in what they have on, and no thicker at the hip than the coat leaves room for. */
  const over = {
    positions: sheet.positions.slice(grid.across * 3),
    gap: sheet.limits.thickness[0] ?? 0,
  };
  const limbs = legs.map(([from, to]) => ({ from, to, isHalved: true }));
  return clothFitted({
    ...sheet,
    ...worn,
    colliders: [...limbColliders(body, inverseBind, limbs, over), clothFloor()],
  });
}
// #endregion

// #region round
/** Somebody else who may be near: what their own clothes are kept out of, and their pose. */
interface Other {
  readonly colliders: readonly ClothCollider[];
  readonly globals: Float32Array;
  readonly model: Float32Array;
}

/** As many as the set-up has `obstacles`. One for each garment, kept from frame to frame. */
const round = new ClothObstacles(10);

/** Once a frame: what is within a stride of the hips, then the step. */
export function stepAmong(
  cloth: SkinnedClothSolver,
  world: PhysicsWorld,
  hips: readonly [number, number, number],
  others: readonly Other[],
  pose: { readonly globals: Float32Array; readonly model: Float32Array },
  dt: number,
): void {
  const [x, y, z] = hips;
  round.gather(world, x, y, z, 1.3);
  others.forEach(({ colliders, globals, model }, i) => {
    /* Each limb is known by a number that no body of the world has, the same in every frame. */
    round.addRig(colliders, globals, model, (1 << 30) + i * 64, x, y, z, 1.3);
  });
  cloth.setObstacles(round.list, round.count);
  cloth.step(pose.globals, pose.model, dt);
}
// #endregion
