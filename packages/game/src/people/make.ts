/** Somebody, made: a simple person out of nothing, a real one out of the person file they are handed. */
import { figureOf } from './figure.ts';
import type { Figure } from './figure.ts';
import type { Look } from './look.ts';
import type { PersonFile } from './real/file.ts';
import type { Fineness } from './real/hair.ts';

/** Somebody to be made: how finely where they are a real one, and what real ones are made of (`personBytes`). */
export interface Wanted {
  readonly look: Look;
  readonly fineness: Fineness;
  readonly person?: Uint8Array<ArrayBuffer>;
}

/** Read once by each thread that makes anybody. */
let file: PersonFile | null = null;

export function makeFigure({ look, fineness, person }: Wanted): Figure | Promise<Figure> {
  if (look.body !== 'real') return figureOf(look);
  /* Said and not swapped for a simple one, which is a picture that looks meant. */
  if (person === undefined)
    throw new Error('makeFigure: a real person is made of `personBytes`, and was handed none');
  return Promise.all([import('./real/file.ts'), import('./real/figure.ts')]).then(
    ([{ readPerson }, { realFigureOf }]) => {
      file ??= readPerson(person);
      return realFigureOf(file, look, fineness);
    },
  );
}
