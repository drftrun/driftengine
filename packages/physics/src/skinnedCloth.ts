/**
 * A skinned cloth on the CPU: the reference solver, and the one WebGL2 and Node run.
 *
 * **Whole fixed steps, whatever the frame.** The set-up names its step (a garment's is 1/60); a
 * caller in the engine's own fixed-step loop calls `step` once a tick, and any other calls `advance`
 * with the frame's time and the remainder waits for the next frame. The cloth therefore behaves the
 * same at 60, 120 and 144 frames a second, and a frame draws it on `alpha` between its last two
 * steps — the engine's rule, and what keeps a high refresh rate from drawing the same cloth twice.
 *
 * **What it gives up**: an `advance` of a long time runs that many steps, with no ceiling; a caller
 * that stalls for a second gets a second of cloth. The engine's loop clamps its own catch-up, and a
 * caller outside it is expected to clamp the time it hands over.
 *
 * Every step allocates nothing. The WebGPU solver in `@driftengine/core` runs the same kernels over
 * the same data (`skinnedClothSolve.ts`, `clothLimits.ts`) under the same `ClothControl`, and is held
 * to this one by a parity check on the device.
 */
import { clothApart, clothNearby, findNearby, movePushed, pushApart } from './clothApart.ts';
import type { ClothApart, ClothNearby } from './clothApart.ts';
import { batchesOf } from './clothBatches.ts';
import { drawCarried } from './clothDrawn.ts';
import type { ClothDrawn } from './clothDrawn.ts';
import { ClothControl } from './clothControl.ts';
import type { ClothDevice } from './clothControl.ts';
import {
  MOST_PRESSED,
  applyColliders,
  applyMaxDistance,
  applyPull,
  applyStops,
} from './clothLimits.ts';
import type { Rub } from './clothLimits.ts';
import { clothStrained, foldsOf, strainAt } from './clothStrain.ts';
import type { ClothStrained } from './clothStrain.ts';
import { clothUpright, moveUpright, pushUpright } from './clothUpright.ts';
import type { ClothUpright } from './clothUpright.ts';
import { carryParticles, clothCarry, readCarry } from './clothCarry.ts';
import { ClothMotion } from './clothMotion.ts';
import type { ClothTargets } from './clothTargets.ts';
import { exactExp } from './exact.ts';
import type { ClothBatches } from './clothBatches.ts';
import {
  finishParticles,
  predictParticles,
  solveBendingBatch,
  solveDistanceBatch,
  solveTethers,
} from './skinnedClothSolve.ts';
import { validateClothSetup } from './skinnedClothSetup.ts';
import type {
  ClothObstacle,
  ClothLimits,
  ResolvedClothParameters,
  SkinnedClothSetup,
  TetherConstraints,
} from './skinnedClothSetup.ts';

/** One kind of constraint, ready to solve: its arrays, its multipliers and its batches. */
interface Solvable {
  readonly indices: Uint32Array;
  readonly rest: Float32Array;
  readonly compliance: Float32Array;
  readonly lambda: Float32Array;
  readonly batches: ClothBatches;
}

function solvable(
  name: string,
  indices: Uint32Array,
  arity: number,
  rest: Float32Array,
  compliance: Float32Array,
  inverseMass: Float32Array,
  given: Uint32Array | undefined,
): Solvable {
  const batches = batchesOf(name, indices, arity, inverseMass, given);
  return { indices, rest, compliance, lambda: new Float32Array(rest.length), batches };
}

/**
 * A garment's particles, constraints and solver state, stepped at the set-up's fixed step. Read
 * `positions` after a step, or `interpolate` between the last two for a frame's `alpha`. The
 * schedule — poses, steps, resets, the blend — is `ClothControl`'s; this is its CPU device.
 */
export class SkinnedCloth {
  /** How many particles. */
  readonly count: number;
  /** Where each particle is now, three floats a particle. */
  readonly positions: Float32Array;
  /** Metres a second, three floats a particle. */
  readonly velocities: Float32Array;
  readonly inverseMass: Float32Array;
  /** The parameters with their defaults filled in. */
  readonly parameters: ResolvedClothParameters;

  /** Where each particle was when the last step began, for drawing on `alpha`. */
  private readonly stepStart: Float32Array;
  /** That and where skinning had each then and as the step ended, which is what a picture is drawn from. */
  private readonly drawn: ClothDrawn;
  /** Where each particle was when the current substep began, for its velocity. */
  private readonly substepStart: Float32Array;
  private readonly distance: Solvable;
  private readonly bending: Solvable | null;
  private readonly tethers: TetherConstraints | null;
  private readonly control: ClothControl;
  private readonly targets: ClothTargets;
  /** Where its body is in each substep, and what of its character's motion it is carried by. */
  private readonly motion: ClothMotion;
  private readonly carry = clothCarry();
  private readonly limits: ClothLimits;
  private readonly pullWeights: Float32Array | null;
  private readonly colliders: number;
  /** What of it is kept out of the rest of it, and how far each particle of that is to be moved. */
  private readonly apart: ClothApart | null;
  private readonly push: Float32Array;
  private readonly nearby: ClothNearby | null;
  /** What of it does not turn inside out, and how far each particle is to be moved for that. */
  private readonly upright: ClothUpright | null;
  private readonly turn: Float32Array;
  private readonly strained: ClothStrained | null;
  private readonly strains: Float32Array;
  /** What friction is worked out from, where anything has any. */
  private readonly rub: Rub | null = null;
  /** The air the cloth drags toward, metres a second: the set-up's until `setWind` says otherwise. */
  private readonly wind: [number, number, number];

  constructor(setup: SkinnedClothSetup) {
    validateClothSetup(setup);
    this.count = setup.positions.length / 3;
    this.positions = new Float32Array(setup.positions);
    this.velocities = new Float32Array(setup.positions.length);
    this.stepStart = new Float32Array(setup.positions);
    this.drawn = {
      start: this.stepStart,
      end: this.positions,
      skinStart: new Float32Array(setup.positions),
      skinEnd: new Float32Array(setup.positions),
    };
    this.substepStart = new Float32Array(setup.positions.length);
    this.inverseMass = new Float32Array(setup.inverseMass);
    const { distance, bending } = setup;
    this.distance = solvable(
      'distance',
      distance.pairs,
      2,
      distance.rest,
      distance.compliance,
      this.inverseMass,
      distance.batches,
    );
    this.bending =
      bending === undefined
        ? null
        : solvable(
            'bending',
            bending.quads,
            4,
            bending.rest,
            bending.compliance,
            this.inverseMass,
            bending.batches,
          );
    this.tethers = setup.tethers ?? null;
    this.limits = setup.limits ?? {};
    this.pullWeights = setup.pullWeights ?? null;
    this.colliders = (setup.colliders?.length ?? 0) + (setup.obstacles ?? 0);
    this.apart = clothApart(setup);
    this.push = new Float32Array((this.apart?.particles.length ?? 0) * 3);
    this.nearby = this.apart === null ? null : clothNearby(this.apart);
    this.upright = clothUpright(setup);
    this.turn = new Float32Array(this.upright === null ? 0 : this.count * 3);
    this.strained = clothStrained(setup);
    this.strains = new Float32Array(this.strained === null ? 0 : this.count * 2);
    /* Made once, so a step builds nothing: the control calls back into the private step. */
    const device: ClothDevice = {
      targetsChanged: () => {},
      rest: () => {
        this.rest();
      },
      step: (fraction, blend, share) => {
        this.stepAt(fraction, blend, share);
      },
    };
    this.control = new ClothControl(setup, device);
    this.parameters = this.control.parameters;
    this.targets = this.control.targets;
    this.motion = new ClothMotion(this.targets);
    const h = this.parameters.step / this.parameters.substeps;
    const { targets, motion } = this;
    if (targets.isRough)
      this.rub = {
        before: this.substepStart,
        from: motion.endsFrom,
        ends: motion.ends,
        turn: motion.turn,
        turnFrom: motion.turnFrom,
        radii: targets.colliderRadii,
        friction: targets.colliderFriction,
        target: motion.skin,
        maxDistance: this.limits.maxDistance ?? null,
        scale: this.parameters.maxDistanceScale,
        press: MOST_PRESSED * h * h,
        share: 0,
      };
    this.wind = [...this.parameters.wind];
  }

  /**
   * How far from its skinned place every particle may be from the next step on, as a share of its max distance: `maxDistanceScale`, while it runs.
   * Drawn down to a tenth and let go again over half a second, a coat that was thrown over somebody's shoulders comes home, whatever held it.
   */
  setMaxDistanceScale(scale: number): void {
    this.control.maxDistanceScale = scale;
    if (this.rub !== null) this.rub.scale = scale;
  }

  /**
   * What of the world is near in this frame, before its pose: `count` of `list`, as many as `SkinnedClothSetup.obstacles` has room for. What was
   * near and is not in it is gone. See `ClothObstacles`, which finds them in a `PhysicsWorld`.
   */
  setObstacles(list: readonly ClothObstacle[], count = list.length): void {
    this.targets.setObstacles(list, count);
  }

  /**
   * The air the steps to come drag the cloth toward, world space, metres a second: the frame's
   * sample of the scene's one wind, so a garment moves with the smoke and the grass rather than
   * with a second wind of its own. See `AGENTS.md`, "One wind, sampled once".
   */
  setWind(x: number, y: number, z: number): void {
    this.wind[0] = x;
    this.wind[1] = y;
    this.wind[2] = z;
  }

  /** See `ClothControl.setPose`. */
  setPose(globals: Float32Array, model: Float32Array): void {
    this.control.setPose(globals, model);
  }

  /** See `ClothControl.reset`. */
  reset(): void {
    this.control.reset();
  }

  /** See `ClothControl.advance`. */
  advance(dt: number): number {
    return this.control.advance(dt);
  }

  /** How far the time handed to `advance` reaches into the next step, 0 to 1. */
  get alpha(): number {
    return this.control.alpha;
  }

  /**
   * Each particle as a picture has it, into `out`: between the start and the end of the last step at `alpha`, and after `advance` carried on with
   * its skin to the latest pose, which is where the body is drawn. See `drawCarried`.
   */
  interpolate(alpha: number, out: Float32Array): void {
    if (this.control.isOfThePicture) {
      drawCarried(
        this.drawn,
        this.targets.latest,
        this.inverseMass,
        this.limits.maxDistance ?? null,
        this.control.maxDistanceScale,
        alpha,
        out,
      );
      return;
    }
    const from = this.stepStart;
    const to = this.positions;
    for (let i = 0; i < to.length; i++) {
      const a = from[i] as number;
      out[i] = a + ((to[i] as number) - a) * alpha;
    }
  }

  /**
   * How much longer or shorter the cloth is at each particle than it was made, along the two ways it runs, two floats a particle: −0.2 is a fifth shorter. As the
   * last step left it, and the same array every time. Null for a set-up that says no `strain`.
   */
  strain(): Float32Array | null {
    if (this.strained === null) return null;
    strainAt(this.strained, this.positions, this.strains);
    return this.strains;
  }

  /** The same as one number a particle, for the renderer's `updateClothParticles`: above 0 squeezed along u, and below 0 along v. False without `strain`. */
  folds(out: Float32Array): boolean {
    const strains = this.strain();
    if (strains === null) return false;
    for (let i = 0; i < this.count; i++)
      out[i] = foldsOf(strains[i * 2] as number, strains[i * 2 + 1] as number);
    return true;
  }

  /** One fixed step, all the way to the latest pose: for a caller in the engine's fixed-step loop, who draws the body between its steps as well. */
  step(): void {
    this.control.step();
  }

  /** Every particle at its latest skinned position, at rest. */
  private rest(): void {
    this.positions.set(this.targets.latest);
    this.stepStart.set(this.positions);
    this.drawn.skinStart.set(this.positions);
    this.drawn.skinEnd.set(this.positions);
    this.velocities.fill(0);
    this.motion.rest();
  }

  /**
   * One fixed step, `fraction` of the way from the last pose to the latest: carried by the share of
   * the character's motion it does not keep, then its substeps — its body moved on, its kinematic particles with it,
   * and the rest predicted, constrained, limited and turned into velocities.
   */
  private stepAt(fraction: number, blend: number, share: number): void {
    /* Where the last step ended, kinematic particles included, before this one moves anything. */
    this.stepStart.set(this.positions);
    this.drawn.skinStart.set(this.drawn.skinEnd);
    this.drawn.skinEnd.set(this.targets.position);
    const { step, substeps, iterations, damping, drag, gravity } = this.parameters;
    const wind = this.wind;
    const targets = this.targets;
    const { linearInertia, angularInertia } = this.parameters;
    readCarry(this.carry, targets.modelBefore, targets.modelNow, linearInertia, angularInertia);
    carryParticles(this.positions, this.velocities, this.inverseMass, this.carry);
    this.motion.begin(fraction, share, this.carry);
    if (this.apart !== null && this.nearby !== null)
      findNearby(this.apart, this.positions, this.nearby);
    const h = step / substeps;
    const invH = 1 / h;
    const invH2 = invH * invH;
    const keep = exactExp(damping * h);
    const dragKeep = exactExp(drag * h);
    /* A compliant constraint's step toward the skinned place: see `SkinnedClothParameters.pull`. */
    const pullStep = this.parameters.pull * h * h;
    for (let s = 0; s < substeps; s++) {
      this.motion.at((s + 1) / substeps);
      /* Where a limb is now less where it was as the step began is what it did in s + 1 of these. */
      if (this.rub !== null) this.rub.share = 1 / (s + 1);
      predictParticles(
        this.positions,
        this.substepStart,
        this.velocities,
        this.inverseMass,
        h,
        keep,
        dragKeep,
        gravity,
        wind,
      );
      placeKinematic(this.positions, this.inverseMass, this.motion.skin);
      this.distance.lambda.fill(0);
      this.bending?.lambda.fill(0);
      for (let pass = 0; pass < iterations; pass++) {
        this.solve(this.distance, solveDistanceBatch, invH2);
        if (this.bending !== null) this.solve(this.bending, solveBendingBatch, invH2);
        const tethers = this.tethers;
        if (tethers !== null) {
          solveTethers(this.positions, tethers.particles, tethers.anchors, tethers.lengths);
        }
      }
      this.limit(pullStep);
      finishParticles(this.positions, this.substepStart, this.velocities, this.inverseMass, invH);
    }
    if (blend > 0) this.blend(blend);
  }

  /**
   * The garment out of itself and none of it inside out, the pull, the limits and the colliders, after the constraints, so a garment
   * pulling into the body loses. The hard limits after what is soft, so they have the last word.
   */
  private limit(pullStep: number): void {
    const { positions, inverseMass, targets, motion, limits } = this;
    const { maxDistanceScale } = this.control;
    const { margin } = this.parameters;
    if (this.apart !== null) {
      pushApart(this.apart, positions, inverseMass, this.push, this.nearby ?? undefined);
    }
    /* Both from where everything is, and then both. */
    if (this.upright !== null)
      pushUpright(this.upright, positions, inverseMass, motion.normal, this.turn);
    if (this.apart !== null) movePushed(this.apart, positions, this.push);
    if (this.upright !== null) moveUpright(positions, this.turn);
    if (pullStep > 0) {
      applyPull(positions, inverseMass, motion.skin, this.pullWeights, pullStep);
    }
    if (limits.maxDistance !== undefined) {
      applyMaxDistance(positions, inverseMass, motion.skin, limits.maxDistance, maxDistanceScale);
    }
    if (limits.backstop !== undefined) {
      applyStops(positions, inverseMass, motion.skin, motion.normal, limits.backstop, -1);
    }
    if (limits.frontstop !== undefined) {
      applyStops(positions, inverseMass, motion.skin, motion.normal, limits.frontstop, 1);
    }
    if (this.colliders > 0) {
      applyColliders(
        positions,
        inverseMass,
        limits.thickness ?? null,
        margin,
        motion.ends,
        targets.colliderRadii,
        motion.turn,
        this.colliders,
        this.rub,
      );
    }
  }

  /** After a reset, the share of the simulation drawn grows from nothing to all over the blend. */
  private blend(share: number): void {
    const target = this.targets.position;
    for (let i = 0; i < this.positions.length; i++) {
      const t = target[i] as number;
      this.positions[i] = t + ((this.positions[i] as number) - t) * share;
      this.velocities[i] = (this.velocities[i] as number) * share;
    }
  }

  /** Every batch of one kind, in colour order. */
  private solve(kind: Solvable, kernel: typeof solveDistanceBatch, invH2: number): void {
    const { batches, order } = kind.batches;
    for (let b = 0; b + 1 < batches.length; b++) {
      kernel(
        this.positions,
        this.inverseMass,
        kind.indices,
        kind.rest,
        kind.compliance,
        kind.lambda,
        order,
        batches[b] as number,
        batches[b + 1] as number,
        invH2,
      );
    }
  }
}

/** Every kinematic particle exactly where skinning puts it in this substep. */
function placeKinematic(
  position: Float32Array,
  inverseMass: Float32Array,
  target: Float32Array,
): void {
  for (let i = 0; i < inverseMass.length; i++) {
    if ((inverseMass[i] as number) !== 0) continue;
    position[i * 3] = target[i * 3] as number;
    position[i * 3 + 1] = target[i * 3 + 1] as number;
    position[i * 3 + 2] = target[i * 3 + 2] as number;
  }
}
