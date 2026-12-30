/**
 * Files that open only with a key: where the key comes from, and what is said to somebody who has none.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about sealed files.
 */
import type { RendererApi } from '@driftengine/core';
import { DrftLoader } from '@driftengine/assets';
import { SealedError, keysFromDate, keysFromServer, openFile } from '@driftengine/drft';

declare const say: (line: string) => void;

// #region keys
/** A server gives a key to whoever may have it, by the cookies of whoever asks: it answers 403 to everybody else. */
const keys = keysFromServer('/api/keys/');
// #endregion

// #region date
/** Or to nobody before a day, by a clock that is not the player's own. */
const theTime = async () => new Date((await (await fetch('/api/now')).json()) as string);
export const onTheDay = keysFromDate(new Date('2027-03-01T18:00:00Z'), theTime, keys);
// #endregion

// #region model
/** A sealed level streams onto the screen as an open one does. */
export async function openChapter(renderer: RendererApi): Promise<DrftLoader | null> {
  const level = new DrftLoader(renderer, { keys });
  await level.load('/chapter2/hall.drft', { fit: 'none' });
  const { phase, message } = level.progress;
  if (phase !== 'failed') return level;
  say(message);
  return null;
}
// #endregion

// #region file
/** Anything else that was sealed, such as a picture, a song or a table of texts. */
export async function readSealed(url: string): Promise<Uint8Array | null> {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  try {
    return await openFile(bytes, keys);
  } catch (error) {
    if (!(error instanceof SealedError)) throw error;
    say(error.state === 'no key' ? 'This chapter opens in March' : error.message);
    return null;
  }
}
// #endregion
