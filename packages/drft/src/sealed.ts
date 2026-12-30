/** Why a sealed file was not opened, apart from a file that is broken: a game has something else to say in each case. */
import { DrftError } from './drftFormat.ts';

/** Why a sealed file stays shut. */
export type SealedState = 'no key' | 'wrong key' | 'changed' | 'no crypto';

const SAYS: Readonly<Record<SealedState, string>> = {
  'no key': 'this file is sealed, and nobody gave the key for it',
  'wrong key': 'this file is sealed, and the key given is another one',
  changed: 'this file is sealed, and its bytes are not the ones that were sealed',
  'no crypto': 'this file is sealed, and a page can open one only from https or localhost',
};

/** A sealed file that was not opened. `state` says why, since a game has something else to say each time. */
export class SealedError extends DrftError {
  readonly state: SealedState;
  /** What the file says of itself without a key: which key opens it, whose it is. */
  readonly of: { readonly key?: string; readonly owner?: string; readonly licence?: string };
  constructor(state: SealedState, of: SealedError['of'] = {}) {
    super(`${SAYS[state]}${of.key === undefined ? '' : ` (the key called "${of.key}")`}`);
    this.name = 'SealedError';
    this.state = state;
    this.of = of;
  }
}
