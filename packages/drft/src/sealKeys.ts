/**
 * Where the key of a sealed file comes from. The game says so with one function, `keys: (id) => Promise<CryptoKey | null>`, and
 * these are the three answers most games give.
 *
 * **What sealing can do and what it cannot.** It keeps files closed to whoever finds them, it keeps a chapter that is not out
 * yet a secret for as long as nobody was sent its key, and it shows that a file was changed. It does not keep a player who has
 * the game from taking the models out of it: whatever opens the files is on their machine, and so is the key while they play.
 */
import { DrftError } from './drftFormat.ts';
import { SealedError } from './sealed.ts';

/** The key called `id`, or null where this player has none. */
export type KeySource = (id: string) => Promise<CryptoKey | null>;

const LONG = 32;

/** The part of the platform that seals; a page has it on https and on localhost, and nowhere else. */
export function cipher(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle; // platform: browser default — Web Crypto is the only cipher this takes, by design
  if (subtle === undefined) throw new SealedError('no crypto');
  return subtle;
}

/** A new key as text, for a file that is never committed. */
export function newGameKey(): string {
  cipher();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(LONG)); // platform: browser default — a key has to be random and never the engine's own sequence
  return btoa(String.fromCharCode(...bytes));
}

/** A key from its text, as `newGameKey` and `driftengine key` write it. */
export async function gameKey(text: string): Promise<CryptoKey> {
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = Uint8Array.from(atob(text.trim()), (one) => one.charCodeAt(0));
  } catch {
    throw new DrftError('a key is 32 bytes in base64, and this is no base64');
  }
  if (bytes.length !== LONG)
    throw new DrftError(`a key is 32 bytes in base64, and this is ${bytes.length}`);
  return cipher().importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** Keys that lie in the build. **It stops casual copying and nothing else**: whoever looks for them finds them. */
export const keysInBuild =
  (keys: Readonly<Record<string, string>>): KeySource =>
  async (id) => {
    const text = keys[id];
    return text === undefined ? null : gameKey(text);
  };

/**
 * Keys a server gives to whoever may have them. It is asked for `url` with the key's name at its end, with the player's
 * cookies; 401, 403 and 404 mean this player has none, and anything else that is not an answer is an error to try again.
 */
export function keysFromServer(
  url: string,
  // platform: browser default — replaced by a host with another way to ask
  ask: (url: string, init: RequestInit) => Promise<Response> = (at, init) => fetch(at, init),
): KeySource {
  const had = new Map<string, Promise<CryptoKey | null>>();
  return (id) => {
    let asked = had.get(id);
    if (asked === undefined) {
      asked = (async () => {
        const answer = await ask(`${url}${encodeURIComponent(id)}`, {
          credentials: 'include',
          cache: 'no-store',
        });
        if (answer.status === 401 || answer.status === 403 || answer.status === 404) return null;
        if (!answer.ok)
          throw new DrftError(`the key "${id}" was asked for and the server said ${answer.status}`);
        return gameKey(await answer.text());
      })();
      had.set(id, asked);
      /* A line that was down for a moment is not the answer for the rest of the game. */
      asked.then(
        (key) => (key === null ? had.delete(id) : undefined),
        () => had.delete(id),
      );
    }
    return asked;
  };
}

/** `keys`, but only from `when` on by the clock given, which for a release that is kept has to be the server's. */
export const keysFromDate =
  (when: Date, now: () => Date | Promise<Date>, keys: KeySource): KeySource =>
  async (id) =>
    (await now()) >= when ? keys(id) : null;
