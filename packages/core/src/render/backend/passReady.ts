/**
 * What registered passes still compile, for `ready`: it waits for the renderer's own shaders, and for those of whoever draws with it.
 *
 * What it gives up is knowing how far a pass is: each counts as one thing to wait for, however many programs it has. What would make it
 * wrong is a pass whose `ready` waits for more than its shaders, and a loading screen would stand for a file.
 */
import type { PassDefinition } from '../pass.ts';

export interface PassesReady {
  /** How many are not done. */
  left(): number;
  readonly settled: Promise<void>;
}

const NONE: PassesReady = { left: () => 0, settled: Promise.resolve() };

/** Ask every pass that has something to compile. One that fails says so itself, and holds nobody up. `onLanded` is called after each. */
export function passesReady(
  passes: readonly (PassDefinition | undefined)[],
  onLanded: () => void,
): PassesReady {
  const waits = passes.flatMap((pass) => {
    const wait = pass?.ready?.();
    return wait === undefined ? [] : [{ wait, label: pass?.label ?? '' }];
  });
  if (waits.length === 0) return NONE;
  let left = waits.length;
  const settled = Promise.all(
    waits.map(async ({ wait, label }) => {
      try {
        await wait;
      } catch (error) {
        console.error(`[driftengine] ${label} could not be made ready:`, error);
      }
      left -= 1;
      onLanded();
    }),
  ).then(() => undefined);
  return { left: () => left, settled };
}
