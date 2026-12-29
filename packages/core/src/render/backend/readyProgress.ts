/**
 * What `ready` tells a loading bar: how many of the shaders it waits for are made, and of how many.
 *
 * **How many is not known at the start**: a feature that comes on compiles what is there again, and a frame drawn meanwhile brings
 * things of its own. So what is left is counted afresh each time one lands, and more of it makes the whole larger rather than what is
 * made smaller. What that gives up is a bar that moves evenly; `SplashProgress` keeps one from going back. What would make it wrong is
 * a count of what is left that leaves out something `ready` waits for, and the bar would stand full while the game waits.
 */
import type { ReadyOptions } from './api.ts';

/** Counts what `left` says is left, and tells `onProgress` of it where it is another number than the last. Cheap where nobody asked. */
export function countsReady(
  left: () => number,
  onProgress: ReadyOptions['onProgress'],
): () => void {
  if (onProgress === undefined) return () => {};
  let made = 0;
  let of = 0;
  return () => {
    const change = left() - (of - made);
    if (change === 0) return;
    if (change > 0) of += change;
    else made -= change;
    onProgress(made, of);
  };
}
