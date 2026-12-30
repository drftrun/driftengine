/**
 * Movements out of a file, played by how far somebody has gone.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about people as files.
 */
import { secondsAt } from '@driftengine/animation';
import type { TakeNotes } from '@driftengine/animation';
import { dataNamed, readDrft } from '@driftengine/drft';

// #region takes
const file = readDrft(await (await fetch('/motion/guard.drft')).arrayBuffer());
const takes = JSON.parse(dataNamed(file.data, 'takes') as string) as Record<string, TakeNotes>;
const walk = takes['walk'] as TakeNotes;

/** The moment of the walk to show for somebody who has come so far, in metres: no foot slides, whatever their pace. */
export const moment = (metres: number) => secondsAt(walk, metres);
// #endregion
