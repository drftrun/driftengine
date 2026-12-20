/** What is asked of whoever makes people, apart from them because a worker is asked in the same words. */
import type { Look } from './look.ts';
import type { Fineness } from './real/hair.ts';

/** Somebody to be made: how finely where they are a real one, and what real ones are made of (`personBytes`). */
export interface Wanted {
  readonly look: Look;
  readonly fineness: Fineness;
  readonly person?: Uint8Array<ArrayBuffer>;
}

/** What a real one is made of. Said and not swapped for a simple one, which is a picture that looks meant. */
export function handed({ person }: Wanted): Uint8Array<ArrayBuffer> {
  if (person === undefined)
    throw new Error('makeFigure: a real person is made of `personBytes`, and was handed none');
  return person;
}
