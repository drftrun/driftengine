/**
 * Who is who from one frame to the next, for a picture that is put together out of several.
 *
 * Edges smoothed over frames, and a picture drawn smaller and rebuilt, look up where each thing was a moment ago, and
 * without being told they take it to have stood still: whoever walks is followed by a ghost. A thing is drawn again in a
 * mirror and in a photograph, and there it is nobody, since one moment has one place for each.
 */
import { createMover } from '@driftengine/core';
import type { Mover } from '@driftengine/core';
import type { Thing } from '../runtime/thing.ts';

let following = false;

/** Whether what is drawn from here on is the picture itself, and one that looks back. */
export function follow(on: boolean): void {
  following = on;
}

/** What says that this is the same part of the same thing as a frame ago, or null where nobody asks. */
export function moverOf(thing: Thing, part: string | number): Mover | null {
  if (!following) return null;
  const key = `mover ${part}`;
  const known = thing.memory.get(key) as Mover | undefined;
  if (known !== undefined) return known;
  const made = createMover();
  thing.memory.set(key, made);
  return made;
}
