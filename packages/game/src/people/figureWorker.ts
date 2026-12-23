/** Simple people off the page's thread: a body is half a second of arithmetic, and a slider that makes one must not freeze. */
import { answerWith } from './answer.ts';
import { figureOf } from './figure.ts';
import { solidOf } from './solid.ts';

answerWith(({ look, solid }) => {
  const figure = figureOf(look);
  return solid === true ? { ...figure, solid: solidOf(figure) } : figure;
});
