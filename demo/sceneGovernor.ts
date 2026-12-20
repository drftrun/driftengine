/**
 * Keep a demo drawing on a machine that cannot hold the rate, instead of taking it away.
 *
 * **The failure this exists for.** A host that measures a demo's frame times has had exactly
 * two things it could do with a bad answer: build the scene again at a cheaper profile, or
 * stop. Both are all or nothing and the second is permanent, so a machine a little short of
 * the rate lost the render for the rest of the visit. On driftengine.dev that read as the
 * frame going black, because a stopped scene hides its canvas and the demos page has no still
 * behind it. The render being taken away was correct at 8 ms a frame.
 *
 * There is a third answer and the engine already had both halves of it: `ResolutionGovernor`,
 * which decides, and `Renderer.applyResolutionScale`, which acts. Nothing joined them for a
 * demo. This is that join, and it is deliberately thin — the policy is the governor's and the
 * measurement is the host's, so what is left here is the wiring and the reason for it.
 *
 * **Why the host drives this rather than the scene.** The same division every other control in
 * `DemoHandle` follows. The host owns the clock, owns pausing, and knows when the tab is
 * hidden; a scene that timed itself would keep animating off screen, which is the bug
 * `frame(dtSec)` is shaped to prevent. So the scene exposes the lever and whoever is holding
 * the clock pulls it.
 *
 * **Why density and not the profile.** Density is the only quality lever that survives being
 * moved while a scene is running. A profile fixes shadow map sizes and wave surfaces when the
 * renderer is built, so changing one means rebuilding every GPU resource the scene hangs off,
 * which is what a remount is for.
 */

import type { GovernorLimits } from '../packages/core/src/index';
import { DensityGovernor } from '../packages/core/src/index';
import type { DemoHandle } from './types';

/**
 * The engine's `DensityGovernor` around a mounted scene, which may have nothing to say about density.
 *
 * Its limits are the engine's `SMOOTH_LIMITS` as they are. They were first found here, on the front page's scene.
 */
export class SceneGovernor {
  private readonly governor: DensityGovernor | undefined;

  /**
   * @param handle The mounted scene. One that exposes no `resolution` is left alone, which is
   *   how a host stays able to mount a scene that has nothing to say about density.
   * @param limits Overrides, which should usually be left alone.
   */
  constructor(handle: DemoHandle, limits: Partial<GovernorLimits> = {}) {
    this.governor =
      handle.resolution === undefined ? undefined : new DensityGovernor(handle.resolution, limits);
  }

  /**
   * Whether there is any softening left to try.
   *
   * **A host must ask this before it gives up on a scene, and the ordering is the whole point.**
   * A probe that stops a scene on its own measurement will always win the race, because it
   * judges over fewer frames than a governor needs to reach a decision: forty-eight against
   * sixty, measured, so the first wiring of this class never dropped a single step and the
   * governor was decoration. The two are not competing answers to one question. Softening is
   * what to do while there is room, and stopping is what to do when there is not.
   */
  get exhausted(): boolean {
    return this.governor === undefined || this.governor.exhausted;
  }

  /** Whether this scene offered a lever at all. */
  get active(): boolean {
    return this.governor !== undefined;
  }

  /** One frame, in the units `DemoHandle.frame` already receives. `hidden` is not slowness: see `DensityGovernor`. */
  observe(dtSec: number, hidden = false): number | null {
    return this.governor?.observe(dtSec, hidden) ?? null;
  }
}
