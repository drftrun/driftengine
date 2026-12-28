/**
 * When a skinned cloth steps: its poses, whole fixed steps, the reset a teleport forces, the steps
 * a reset settles and the blend back into the simulation after it — apart from what a step does to
 * the particles, which a `ClothDevice` owns.
 *
 * **Apart so that two solvers take one decision.** `SkinnedCloth` here moves particles in arrays on
 * the CPU; `@driftengine/core` moves them in buffers on a GPU. Both are driven by this, so a frame
 * runs the same steps at the same fractions on either, a teleport resets both at the same pose, and
 * a blend reaches the simulation over the same steps — which is what lets the device parity check
 * compare positions rather than schedules.
 *
 * **What it gives up**: a device sees a step as a fraction and a blend share, not as the arrays it
 * came from, so a device that wanted a different schedule — substeps chosen per frame, say — would
 * have to grow this rather than decide it alone.
 */
import { jumped } from './clothPose.ts';
import { ClothTargets } from './clothTargets.ts';
import { resolveClothParameters } from './skinnedClothSetup.ts';
import type { ResolvedClothParameters, SkinnedClothSetup } from './skinnedClothSetup.ts';

/** What moves a skinned cloth's particles: the CPU's arrays, or a GPU's buffers. */
export interface ClothDevice {
  /**
   * The targets changed what they hold — took a pose, settled on it, or consumed the one a frame
   * stepped toward. A device that keeps its own copy of the skinned positions follows here.
   */
  targetsChanged(change: 'posed' | 'settled' | 'consumed'): void;
  /** Every particle at its latest skinned position, at rest, its step start with it. */
  rest(): void;
  /**
   * One fixed step, `fraction` of the way from the last pose to the latest. `blend` is the share of
   * the simulation kept against the skinned pose after it, or 0 for no blend at all — not 1, which
   * is a real last step of a blend and is applied. `share` is how much of the way from the last pose to the latest falls in
   * this step, or 0 where no pose came since: over which its substeps move the body.
   */
  step(fraction: number, blend: number, share: number): void;
}

/** A skinned cloth's schedule, over one device. */
export class ClothControl {
  readonly parameters: ResolvedClothParameters;
  /** `SkinnedClothParameters.maxDistanceScale`, and what it is changed to while it runs. */
  maxDistanceScale: number;
  /** Whether a picture has the body at its latest pose, which it has where the cloth is given a picture's time: see `drawCarried`. */
  isOfThePicture = false;
  readonly targets: ClothTargets;
  private accumulator = 0;
  /** Settle steps a reset has left, run a share at a time: see `settle`. */
  private settleLeft = 0;
  /** Steps left in the blend from the skinned pose after a reset. */
  private blendLeft = 0;
  /** Whether a pose has come since steps last ran, so that colliders have moved. */
  private isPosed = false;

  /**
   * `particlesOnCpu` false leaves the skinned particle positions to the device: the targets keep
   * the model matrices, the skin matrices and the colliders, which is all a GPU needs from them.
   */
  constructor(
    setup: SkinnedClothSetup,
    private readonly device: ClothDevice,
    particlesOnCpu = true,
  ) {
    this.parameters = resolveClothParameters(setup.parameters);
    this.maxDistanceScale = this.parameters.maxDistanceScale;
    this.targets = new ClothTargets(setup, particlesOnCpu);
  }

  /**
   * The skeleton's pose for the steps to come: each joint's global matrix, model space, sixteen
   * floats a joint, and the model matrix. The first pose, and one past the teleport thresholds,
   * resets the cloth to it; any other is reached across the steps of the next `advance`.
   */
  setPose(globals: Float32Array, model: Float32Array): void {
    const { teleportDistance, teleportAngle } = this.parameters;
    const first = !this.targets.posed;
    const jump = !first && jumped(this.targets.model, model, teleportDistance, teleportAngle);
    this.targets.pose(globals, model);
    this.isPosed = true;
    this.device.targetsChanged('posed');
    if (first || jump) this.reset();
  }

  /**
   * Every particle at its skinned position, at rest; then, with the time it is given, the set-up's settle steps over its
   * first pictures, and its blend steps from the skinned pose into the simulation.
   *
   * **None of them here**, since a game that resets a garment and then says where it stands has reset it twice: the jump
   * there is a teleport. Nor all of them in the next picture: a coat's hundred and sixty held a strong card for a quarter
   * of a second. What it gives up: a garment hangs a few pictures after its reset, unless `settleOver` is 1.
   */
  reset(): void {
    this.targets.settle();
    this.device.targetsChanged('settled');
    this.device.rest();
    this.accumulator = 0;
    this.blendLeft = 0;
    this.isPosed = false;
    this.settleLeft = this.parameters.settleSteps;
    this.blendLeft = this.parameters.blendSteps;
  }

  /**
   * Advance by `dt` seconds of the caller's time, in whole fixed steps; how many ran. The remainder
   * is kept for the next call, and `alpha` says how far into the next step it reaches. At most
   * `maxSteps` run, reaching the latest pose all the same; the whole steps past them are dropped.
   */
  advance(dt: number): number {
    this.isOfThePicture = true;
    this.settle();
    this.accumulator += dt;
    const step = this.parameters.step;
    /* A millionth of a step of slack, so 1/30 is two steps of 1/60 and not one and a remainder. */
    const whole = Math.floor((this.accumulator + step * 1e-6) / step);
    const steps = Math.min(whole, this.parameters.maxSteps);
    /* Dropped in one subtraction; the steps that run take theirs one at a time, as they always did. */
    if (whole > steps) this.accumulator -= (whole - steps) * step;
    for (let k = 0; k < steps; k++) {
      this.accumulator -= step;
      this.stepAt((k + 1) / steps, steps);
    }
    if (steps > 0) this.consume();
    if (this.accumulator < 0) this.accumulator = 0;
    return steps;
  }

  /** How far the time handed to `advance` reaches into the next step, 0 to 1. */
  get alpha(): number {
    return Math.min(1, this.accumulator / this.parameters.step);
  }

  /** One fixed step, all the way to the latest pose: for a caller in the engine's fixed-step loop. */
  step(): void {
    this.isOfThePicture = false;
    this.settle();
    this.stepAt(1, 1);
    this.consume();
  }

  /**
   * A picture's share of what a reset has left to settle, at the pose its body had, and before the steps that move it on.
   *
   * **Beside the blend and not before it.** A blend starts from how the cloth is worn, so one that came after all the settling
   * took it back: a cape worn 35 degrees off a back was at 30 again a few steps after forty that had hung it.
   */
  private settle(): void {
    if (this.settleLeft === 0) return;
    const { settleSteps, settleOver } = this.parameters;
    const share = Math.min(this.settleLeft, Math.ceil(settleSteps / settleOver));
    this.settleLeft -= share;
    for (let s = 0; s < share; s++) {
      this.targets.at(0);
      this.device.step(0, 0, 0);
    }
  }

  private consume(): void {
    this.isPosed = false;
    this.targets.consume();
    this.device.targetsChanged('consumed');
  }

  /** The targets moved to `fraction`, the share a blend keeps, then the device's step, one of `steps`. */
  private stepAt(fraction: number, steps: number): void {
    this.targets.at(fraction);
    let blend = 0;
    if (this.blendLeft > 0) {
      blend = (this.parameters.blendSteps - this.blendLeft + 1) / this.parameters.blendSteps;
      this.blendLeft--;
    }
    this.device.step(fraction, blend, this.isPosed ? 1 / steps : 0);
  }
}
