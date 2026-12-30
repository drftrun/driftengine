/**
 * Saves that go on from every version before, and two devices that both played on.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about saves.
 */
import { SaveSlots, defaultStore } from '@driftengine/core';
import type { SaveSchema } from '@driftengine/core';

declare const ask: (question: string) => Promise<boolean>;

// #region schema
interface Progress {
  readonly gold: number;
  readonly places: readonly string[];
}

/** Version 2 has a list of places where version 1 had one. A step leads from each version to the next, and none is touched again. */
const PROGRESS: SaveSchema<Progress> = {
  version: 2,
  steps: {
    1: (old) => {
      const { gold, place } = old as { gold: number; place: string };
      return { gold, places: [place] };
    },
  },
  check: (state) => (Array.isArray((state as Progress).places) ? null : 'it has no places'),
};
const saves = new SaveSlots<Progress>(defaultStore(), PROGRESS, { key: 'harbour' });
// #endregion

// #region use
export function save(progress: Progress): void {
  saves.write('evening', progress);
}

/** What was there, or why it is not: `damaged`, `newer` or `unreadable`, with a sentence for the player. */
export function load(): Progress | string | null {
  const found = saves.read('evening');
  if (found === null) return null;
  return found.ok ? found.state : found.says;
}
// #endregion

// #region devices
/** A save of the same slot that came from an account, a file or another device. */
export async function bring(text: string): Promise<void> {
  if (saves.bring('evening', text) !== 'both') return;
  /* Played on here and there since they were one. No clock can say which is meant. */
  const isTheirs = await ask('Both this device and the other one played on. Take the other one?');
  saves.bring('evening', text, (mine, theirs) => (isTheirs ? theirs : mine));
}
// #endregion
