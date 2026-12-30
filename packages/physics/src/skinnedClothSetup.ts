/**
 * What a skinned cloth is made from: particles, their limits, the constraints between them and the
 * numbers the solver runs at — plain arrays, so a port decoding a middleware's cooked data hands it
 * over as it decoded it, and the GPU solver uploads the same arrays the CPU one reads.
 *
 * **Skinned** because its anchor is a skeleton rather than a world: a kinematic particle (inverse
 * mass 0) is placed by its joint influences every step, and every limit is measured from where
 * skinning would put a particle. `ClothBody` is the other kind — a sheet in a physics world — and
 * stays that.
 *
 * Validated at construction and refused by name: a cloth whose arrays disagree in length would read
 * past an end on the GPU, where nothing says so.
 */

import { clothApartWrong } from './clothApart.ts';
import type { ClothSelfCollision } from './clothApart.ts';
import { sayGoesBetween } from './clothBetween.ts';
import { clothUprightWrong } from './clothUpright.ts';
import type { ClothUprightSetup } from './clothUpright.ts';
import type { ClothStrain } from './clothStrain.ts';

/** Distance constraints: two particles, a rest length, a compliance (metres per newton). */
export interface DistanceConstraints {
  /** Two particle indices a constraint. */
  readonly pairs: Uint32Array;
  readonly rest: Float32Array;
  readonly compliance: Float32Array;
  /**
   * Graph-colour batches, as offsets into the constraints: batch `b` is constraints
   * `batches[b]` to `batches[b + 1]`, none of which moves a particle another in the batch moves.
   * Absent, the solver colours them itself. Given, they are checked and refused if they overlap.
   */
  readonly batches?: Uint32Array;
}

/** Dihedral bending: four particles — the shared edge, then each triangle's far corner. */
export interface BendingConstraints {
  readonly quads: Uint32Array;
  /** The angle between the two triangles' normals at rest, in radians: π is flat. */
  readonly rest: Float32Array;
  readonly compliance: Float32Array;
  readonly batches?: Uint32Array;
}

/** Long-range attachments: a particle may be no further than a length from a kinematic anchor. */
export interface TetherConstraints {
  readonly particles: Uint32Array;
  readonly anchors: Uint32Array;
  readonly lengths: Float32Array;
}

/**
 * Where a particle may not go, measured from where skinning puts it. Each optional, one entry a
 * particle (two for a stop), and `Infinity` is none — which is how cooked data says it.
 */
export interface ClothLimits {
  /** Metres from the skinned position a particle may not leave: a sphere around it. */
  readonly maxDistance?: Float32Array;
  /**
   * A distance and a radius a particle: a sphere behind the skinned position, along its normal, which has to face away from the body.
   * A garment that faces it is told so as it is made.
   */
  readonly backstop?: Float32Array;
  /** The same in front. */
  readonly frontstop?: Float32Array;
  /** Metres a particle keeps from a collider's surface. */
  readonly thickness?: Float32Array;
  /**
   * @deprecated Never simulated, and is not now: a flag a particle does not say what is kept out of what. See
   * `SkinnedClothSetup.selfCollision`, which does.
   */
  readonly selfCollision?: Uint8Array;
}

/**
 * What cloth is kept out of: a sphere, a tapered capsule along its frame's +Z, a box, or a plane that faces along it, behind which all is solid.
 *
 * Its frame is in its joint's own space, so it rides the joint whatever the animation does; or in the world, where it names no joint. They
 * are applied in their order and the last has the last word, so a floor goes after the legs that lie on it.
 */
export interface ClothCollider {
  /** The joint it rides. Absent, it stands in the world. */
  readonly joint?: number;
  /** What a sphere or a capsule has to have, in metres. A plane has none. */
  readonly radius?: number;
  /** Everything behind the frame's X and Y, on the side its +Z faces away from. */
  readonly plane?: boolean;
  /** A box round its frame's origin, by half of how wide, high and deep it is; `radius` rounds it off where it is given. */
  readonly box?: ArrayLike<number>;
  /** How hard cloth slides on it: the garment's `friction` where absent. */
  readonly friction?: number;
  /**
   * That a round one only pushes cloth to a side, in the level, and neither holds it nor bears it. **For an arm, and for hips under a coat
   * thrown up over them**: what lies on either would stay there for good while it is at rest, and slides off somebody who lives.
   */
  readonly isAside?: boolean;
  /** The radius at the far end; the same as `radius` where absent. */
  readonly radius2?: number;
  /** Metres along the frame's +Z; zero or absent is a sphere. */
  readonly length?: number;
  /** Sixteen floats, column-major, in the joint's space or the world; identity where absent. Read at every pose, so it may be written to. */
  readonly frame?: Float32Array;
}

/** A level floor in the world, at a height in metres. The last of a garment's colliders, so nothing that lies on it presses cloth through. */
export function clothFloor(height = 0): ClothCollider {
  return {
    plane: true,
    frame: Float32Array.from([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, height, 0, 1]),
  };
}

/**
 * One of the things of the world that come near a garment and go: see `SkinnedClothSetup.obstacles`. It names no joint. `id` is what it is known by
 * from frame to frame, which is how far it has moved since.
 */
export interface ClothObstacle extends Omit<ClothCollider, 'joint'> {
  readonly id: number;
}

/** What stands for the radius of what is not round, where a solver tells them apart: a plane, a box, and a place with nothing in it. */
export const PLANE_RADIUS = -1;
export const BOX_RADIUS = -2;
export const NO_RADIUS = -3;
/** What stands for the friction of one that only pushes to a side. */
export const ASIDE = -1;

/** What the solver runs at. Every field has a default; the defaults are a garment's, not a sheet's. */
export interface SkinnedClothParameters {
  /** The fixed step, in seconds. The solver runs whole steps whatever the frame. Default 1/60. */
  readonly step?: number;
  /**
   * The most whole steps one `advance` runs; the time past them is dropped, not owed to the next
   * frame. Default none, so `advance(1)` is a second of cloth. A caller handing it each frame's time
   * wants two to four: unbounded, a slow frame's steps make the next frame slower, which hands it
   * more time again. What it gives up: past the cap the cloth runs slower than the clock.
   */
  readonly maxSteps?: number;
  /** Substeps a step. Default 1. */
  readonly substeps?: number;
  /** Constraint passes a substep. Default 4. */
  readonly iterations?: number;
  /** Metres a second squared, world space. Default [0, −9.81, 0]. */
  readonly gravity?: readonly [number, number, number];
  /**
   * The log of the velocity kept after a second: `ln 0.25` keeps a quarter. Zero is none; it is
   * applied as `exp(damping · h)` a substep, so it means one thing at every step length.
   */
  readonly damping?: number;
  /** The same, of the velocity relative to the wind: how fast the air takes the cloth with it. */
  readonly drag?: number;
  /**
   * How hard each particle is drawn back toward where skinning puts it, as a stiffness: metres a
   * second squared toward its skinned position for every metre it is away from it. Zero, the
   * default, is none. A particle at rest under gravity alone sits `9.81 / pull` metres below its
   * skinned place, whatever the step.
   *
   * **For a garment made to hold a shape gravity would undo**: styled hair held by a few pinned
   * particles at its roots keeps the shape it was made in at rest and swings out of it only as the
   * body moves, then settles back. The hard limits cannot do that: a max distance is a sphere a
   * particle may fall anywhere inside, so hair falls to its edge and hangs.
   *
   * **A stiffness, not a share of the offset kept a second as `damping` is.** Applied first among
   * the limits, after the constraints, each substep keeping `1 / (1 + pull · h²)` of the offset: a
   * compliant constraint's step, so the shape it holds against gravity is one length at every step.
   * A share scaled by the step as `damping` is would hold a sag proportional to the step: hair
   * authored to keep 0.7 of its offset a 1/60 step sags 6.36, 3.49 and 1.83 mm at 1/60, 1/120 and
   * 1/240 that way, where this holds 6.36 mm at all three. A share `k` kept a step at a step `s` is `(1 / k − 1) / s²` here, and keeps
   * exactly `k` at that step. `SkinnedClothSetup.pullWeights` weighs it particle by particle, so a
   * strap can be held at its root and hang free at its tip. **What it gives up**: it is a pull
   * rather than a limit, so a hard blow still takes a particle out of shape for a moment; and with
   * no `damping` a stiff one rings, at a rate a coarse step damps more than a fine one does.
   */
  readonly pull?: number;
  /**
   * Metres a second, world space: the air the cloth starts in. Default still air. A garment in a
   * scene follows the scene's wind a frame at a time, through `setWind`.
   */
  readonly wind?: readonly [number, number, number];
  /**
   * How much of the character's own movement and turning the cloth keeps as its own, 0 to 1: 1 is
   * simulated wholly in the world, so a dash leaves the hem behind; 0 moves it with the character.
   * Default 1.
   */
  readonly linearInertia?: number;
  readonly angularInertia?: number;
  /** Scales every max distance, for a garment worn looser or tighter than cooked. Default 1. */
  readonly maxDistanceScale?: number;
  /** Metres added to every collider's radius, beyond a particle's own thickness. Default 0. */
  readonly margin?: number;
  /**
   * Has every round collider push as much farther out as it takes for the cloth between its points to stay off it as well, and not the points alone: a heel under a hem, a finger, a strap.
   * Default false, since a garment that is fitted to its body would stand off it by that; a collider too thin for its net is said once in the console. See `clothBetween.ts`.
   */
  readonly keepsBetween?: boolean;
  /**
   * How hard it slides on what it lies on, as a coefficient: what holds it is at most so many times what presses it. Cloth on cloth is about
   * 0.4. Default 0, on which it slides as on ice.
   *
   * **Against how the collider moves**, so a leg that swings takes with it what lies on it. It never holds a particle
   * farther from its skinned place than its max distance, or a thigh would keep what its own seam pulls away. What it gives up: a limb that turns about its own
   * length does not wind cloth up, since a collider's movement is that of its two ends.
   */
  readonly friction?: number;
  /** A move of the character's origin past this, between two poses, resets the cloth. Default none. */
  readonly teleportDistance?: number;
  /** A turn past this many radians between two poses resets it too. Default none. */
  readonly teleportAngle?: number;
  /** Steps run when the cloth is reset, beside those of the time it is given, so it starts hanging rather than falling. */
  readonly settleSteps?: number;
  /**
   * Over how many pictures those steps are run, a share in each: 4 unless said otherwise. They cost what any step does, so all of
   * a heavy garment's in one picture hold that picture up. For a garment that has to hang in the first one, 1, and `blendSteps`
   * 0 with it, since a blend starts from how it is worn.
   */
  readonly settleOver?: number;
  /** Steps over which a reset cloth blends from its skinned pose into its simulation. */
  readonly blendSteps?: number;
}

/** Everything a skinned cloth is made from. */
export interface SkinnedClothSetup {
  /** Rest positions, three floats a particle, in the space the skinning starts from. */
  readonly positions: Float32Array;
  /** One a particle: zero is kinematic, following its skinned position exactly. */
  readonly inverseMass: Float32Array;
  readonly distance: DistanceConstraints;
  readonly bending?: BendingConstraints;
  readonly tethers?: TetherConstraints;
  readonly parameters: SkinnedClothParameters;
  /** Rest normals, three floats a particle: what a backstop and a frontstop are measured along. */
  readonly normals?: Float32Array;
  /** Up to eight joint influences a particle, as `MeshData` carries them. Absent: not skinned. */
  readonly joints?: Float32Array;
  readonly weights?: Float32Array;
  readonly joints2?: Float32Array;
  readonly weights2?: Float32Array;
  /** Sixteen floats a joint: each joint's inverse bind matrix, column-major. */
  readonly inverseBind?: Float32Array;
  readonly limits?: ClothLimits;
  readonly colliders?: readonly ClothCollider[];
  /**
   * How many things of the world the solver has room for beside those, handed to it anew in every frame by `setObstacles`: crates, walls, and
   * whoever else is near. They come after `colliders`, so they have the last word. Default 0. Each costs what a collider does, there or not.
   */
  readonly obstacles?: number;
  /**
   * One a particle, 0 to 1: how much of the garment's `pull` draws it toward its skinned place,
   * each substep keeping `1 / (1 + w · pull · h²)` of its offset. Absent, every particle takes the
   * whole pull. **For a garment held unevenly**: a strap held at its root and free at its tip, a
   * styled fringe held nearly whole while the body of a coat swings free. A weight of 0 is no pull
   * at all, which is a free particle, not a kinematic one: `inverseMass` is what pins.
   */
  readonly pullWeights?: Float32Array;
  /**
   * Which pieces of the garment are kept out of each other: a sleeve out of the side it hangs against, which folds there and is not pressed through.
   * It needs cloth to fold with, so a `maxDistance` of more than nothing on both.
   */
  readonly selfCollision?: ClothSelfCollision;
  /**
   * Which of its triangles do not turn inside out, for what is worn close. It goes by which way `normals` face on the body as it is, so it needs those. See `clothUpright.ts`, and
   * `clothNet`, which asks for it.
   */
  readonly upright?: ClothUprightSetup;
  /**
   * Which way its cloth runs, for what is drawn on it to go by how much it is squeezed: see `SurfaceDetail.wrinkles`. Nothing is worked out where it is absent.
   */
  readonly strain?: ClothStrain;
}

/** The parameters with every default filled in. */
export interface ResolvedClothParameters {
  readonly step: number;
  readonly maxSteps: number;
  readonly substeps: number;
  readonly iterations: number;
  readonly gravity: readonly [number, number, number];
  readonly damping: number;
  readonly drag: number;
  readonly pull: number;
  readonly wind: readonly [number, number, number];
  readonly linearInertia: number;
  readonly angularInertia: number;
  readonly maxDistanceScale: number;
  readonly margin: number;
  readonly friction: number;
  readonly teleportDistance: number;
  readonly teleportAngle: number;
  readonly settleSteps: number;
  readonly settleOver: number;
  readonly blendSteps: number;
}

export function resolveClothParameters(
  parameters: SkinnedClothParameters,
): ResolvedClothParameters {
  return {
    step: parameters.step ?? 1 / 60,
    maxSteps: Math.max(1, Math.floor(parameters.maxSteps ?? Infinity)),
    substeps: Math.max(1, Math.floor(parameters.substeps ?? 1)),
    iterations: Math.max(1, Math.floor(parameters.iterations ?? 4)),
    gravity: parameters.gravity ?? [0, -9.81, 0],
    damping: parameters.damping ?? 0,
    drag: parameters.drag ?? 0,
    pull: parameters.pull ?? 0,
    wind: parameters.wind ?? [0, 0, 0],
    linearInertia: Math.min(1, Math.max(0, parameters.linearInertia ?? 1)),
    angularInertia: Math.min(1, Math.max(0, parameters.angularInertia ?? 1)),
    maxDistanceScale: parameters.maxDistanceScale ?? 1,
    margin: parameters.margin ?? 0,
    friction: parameters.friction ?? 0,
    teleportDistance: parameters.teleportDistance ?? Infinity,
    teleportAngle: parameters.teleportAngle ?? Infinity,
    settleSteps: Math.max(0, Math.floor(parameters.settleSteps ?? 0)),
    settleOver: Math.max(1, Math.floor(parameters.settleOver ?? 4)),
    blendSteps: Math.max(0, Math.floor(parameters.blendSteps ?? 0)),
  };
}

/** How plainly a garment has to face its own middle to be told so: 1 is all of it, and a flat sheet is at nothing. */
const FACES_IN = -0.5;
/** And how far round somebody it has to go to face anywhere, as a part of how wide it is: the middle of a flat sheet is off it by what is rounded. */
const GOES_ROUND = 1e-3;

/**
 * Say that a garment with back stops faces the body it is worn on.
 *
 * A back stop is a ball behind a particle, against its normal, so on cloth whose triangles were wound the other way it is a ball in front, and
 * pushes the cloth into whoever wears it. Nothing else minds which way they are wound, so nothing else says so. Known by whether its normals
 * point away from its middle: they do on whatever goes round somebody, an open coat or a cape as well.
 *
 * What it gives up is a garment made of several pieces of which one faces in, and it is said and not refused, since a sheet that is bowed in on
 * purpose is a set-up too.
 */
function sayFacesIn({ positions, normals, limits }: SkinnedClothSetup): void {
  const stops = limits?.backstop;
  if (stops === undefined || normals === undefined) return;
  const count = positions.length / 3;
  const middle = [0, 0, 0];
  for (let i = 0; i < positions.length; i++)
    middle[i % 3] = (middle[i % 3] as number) + (positions[i] as number) / count;
  let out = 0;
  let all = 0;
  let wide = 0;
  for (let i = 0; i < count; i++) {
    if (!((stops[i * 2 + 1] as number) > 0)) continue;
    let away = 0;
    for (let c = 0; c < 3; c++) {
      const from = (positions[i * 3 + c] as number) - (middle[c] as number);
      away += from * (normals[i * 3 + c] as number);
      wide += Math.abs(from);
    }
    out += away;
    all += Math.abs(away);
  }
  if (all <= GOES_ROUND * wide || out > FACES_IN * all) return;
  console.warn(
    '[driftengine] skinned cloth: this garment faces in, toward whoever wears it, and it has back stops. A back stop pushes ' +
      'against the normals, so these push the cloth into the body. Wind its triangles the other way, or turn its normals round.',
  );
}

/** Refuse a set-up whose arrays disagree, naming the array and both lengths. */
export function validateClothSetup(setup: SkinnedClothSetup): void {
  const count = setup.positions.length / 3;
  const fail = (what: string): never => {
    throw new Error(`skinned cloth: ${what}`);
  };
  if (!Number.isInteger(count) || count === 0) {
    fail(
      `positions hold ${setup.positions.length} floats, which is not a whole number of particles`,
    );
  }
  if (setup.inverseMass.length !== count) {
    fail(`inverseMass has ${setup.inverseMass.length} entries for ${count} particles`);
  }
  const indices = (name: string, values: Uint32Array, arity: number, constraints: number): void => {
    if (values.length !== constraints * arity) {
      fail(`${name} has ${values.length} indices for ${constraints} constraints of ${arity}`);
    }
    for (let i = 0; i < values.length; i++) {
      if ((values[i] as number) >= count)
        fail(`${name}[${i}] names particle ${values[i]} of ${count}`);
    }
  };
  const { distance, bending, tethers, parameters } = setup;
  const links = distance.rest.length;
  if (distance.compliance.length !== links)
    fail(`distance compliance has ${distance.compliance.length} for ${links}`);
  indices('distance.pairs', distance.pairs, 2, links);
  if (bending !== undefined) {
    const quads = bending.rest.length;
    if (bending.compliance.length !== quads)
      fail(`bending compliance has ${bending.compliance.length} for ${quads}`);
    indices('bending.quads', bending.quads, 4, quads);
  }
  if (tethers !== undefined) {
    const n = tethers.lengths.length;
    indices('tethers.particles', tethers.particles, 1, n);
    indices('tethers.anchors', tethers.anchors, 1, n);
    for (let i = 0; i < n; i++) {
      if ((setup.inverseMass[tethers.anchors[i] as number] as number) !== 0) {
        fail(`tether ${i} is anchored to particle ${tethers.anchors[i]}, which is not kinematic`);
      }
    }
  }
  const step = parameters.step ?? 1 / 60;
  if (!(step > 0)) fail(`a step of ${step} seconds`);
  /* A stiffness below zero pushes a particle away from its skinned place rather than toward it. */
  const pull = parameters.pull ?? 0;
  if (!(pull >= 0 && pull < Infinity)) fail(`a pull of ${pull}: a stiffness, zero or above`);
  const per = (name: string, values: ArrayLike<number> | undefined, width: number): void => {
    if (values !== undefined && values.length !== count * width) {
      fail(`${name} has ${values.length} entries for ${count} particles of ${width}`);
    }
  };
  per('normals', setup.normals, 3);
  per('joints', setup.joints, 4);
  per('weights', setup.weights, 4);
  per('joints2', setup.joints2, 4);
  per('weights2', setup.weights2, 4);
  per('limits.maxDistance', setup.limits?.maxDistance, 1);
  per('limits.backstop', setup.limits?.backstop, 2);
  per('limits.frontstop', setup.limits?.frontstop, 2);
  per('limits.thickness', setup.limits?.thickness, 1);
  per('limits.selfCollision', setup.limits?.selfCollision, 1);
  per('pullWeights', setup.pullWeights, 1);
  per('strain.uvs', setup.strain?.uvs, 2);
  const weights = setup.pullWeights;
  for (let i = 0; weights !== undefined && i < weights.length; i++) {
    const w = weights[i] as number;
    if (!(w >= 0 && w <= 1)) fail(`pullWeights[${i}] is ${w}: a share of the pull, 0 to 1`);
  }
  if ((setup.joints === undefined) !== (setup.weights === undefined))
    fail('joints without weights, or weights without joints');
  if ((setup.joints2 === undefined) !== (setup.weights2 === undefined))
    fail('joints2 without weights2, or the reverse');
  if (setup.joints2 !== undefined && setup.joints === undefined)
    fail('a second set of influences without the first');
  const bones = (setup.inverseBind?.length ?? 0) / 16;
  if (!Number.isInteger(bones))
    fail(`inverseBind holds ${setup.inverseBind?.length} floats, not a whole number of matrices`);
  if (setup.joints !== undefined && bones === 0)
    fail('joints without inverseBind matrices to skin them by');
  for (const set of [setup.joints, setup.joints2]) {
    if (set === undefined) continue;
    for (let i = 0; i < set.length; i++) {
      if ((set[i] as number) >= bones) fail(`a particle names joint ${set[i]} of ${bones}`);
    }
  }
  const apart = clothApartWrong(setup);
  if (apart !== null) fail(apart);
  const upright = clothUprightWrong(setup);
  if (upright !== null) fail(upright);
  sayFacesIn(setup);
  sayGoesBetween(setup);
  if ((setup.parameters.friction ?? 0) < 0) fail(`friction is ${setup.parameters.friction}`);
  (setup.colliders ?? []).forEach((collider, k) => {
    const { joint, radius, plane, box } = collider;
    if (joint !== undefined && joint >= bones)
      fail(`collider ${k} is on joint ${joint} of ${bones}`);
    if (plane !== true && box === undefined && !((radius ?? 0) > 0))
      fail(`collider ${k} has radius ${radius}`);
    if (box !== undefined && !(box.length === 3 && [0, 1, 2].every((c) => (box[c] as number) > 0)))
      fail(`collider ${k} is a box of ${Array.from(box).join(' by ')}`);
    if ((collider.friction ?? 0) < 0) fail(`collider ${k} has friction ${collider.friction}`);
    if (collider.frame !== undefined && collider.frame.length !== 16)
      fail(`collider ${k}'s frame is not sixteen floats`);
  });
}
