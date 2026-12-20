/** Somebody, made: a simple person out of nothing, a real one out of the person file they are handed. */
import { figureOf } from './figure.ts';
import type { Figure } from './figure.ts';
import { handed } from './wanted.ts';
import type { Wanted } from './wanted.ts';

/** On the thread that asks. What makes a real one is loaded with the first of them, which no worker can do: see `maker.ts`. */
export function makeFigure(wanted: Wanted): Figure | Promise<Figure> {
  const { look, fineness } = wanted;
  if (look.body !== 'real') return figureOf(look);
  const person = handed(wanted);
  return import('./real/made.ts').then(({ madeReal }) => madeReal(look, fineness, person));
}
