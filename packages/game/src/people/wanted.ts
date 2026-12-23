/** What is asked of whoever makes people, apart from them because a worker is asked in the same words. */
import type { Look } from './look.ts';
import type { Fineness } from './real/hair.ts';

/** Somebody to be made: how finely where they are a real one, and what real ones are made of (`personBytes`). */
export interface Wanted {
  readonly look: Look;
  readonly fineness: Fineness;
  readonly person?: Uint8Array<ArrayBuffer>;
  /** Make them solid as well: another second of it, for whoever keeps their hands out of themselves or rests one on a hip. */
  readonly solid?: boolean;
  /** And what their hair is grown from, for whoever has it drawn hair by hair. */
  readonly combed?: boolean;
}

/** What a real one is made of. Said and not swapped for a simple one, which is a picture that looks meant. */
export function handed({ person }: Wanted): Uint8Array<ArrayBuffer> {
  if (person === undefined)
    throw new Error('makeFigure: a real person is made of `personBytes`, and was handed none');
  return person;
}
