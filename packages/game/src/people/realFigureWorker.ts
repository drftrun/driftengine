/**
 * Real people off the page's thread, in a worker of their own. One worker for both would have to load what makes a real
 * person as it goes, which a bundler cannot make of a worker, or carry it into every game with a simple one in it.
 */
import { answerWith } from './answer.ts';
import { solidOf } from './solid.ts';
import { handed } from './wanted.ts';
import { madeReal } from './real/made.ts';

answerWith((wanted) => {
  const figure = madeReal(wanted.look, wanted.fineness, handed(wanted), wanted.combed);
  return wanted.solid === true ? { ...figure, solid: solidOf(figure) } : figure;
});
