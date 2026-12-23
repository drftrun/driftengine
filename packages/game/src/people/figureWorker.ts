/** Simple people off the page's thread: a body is half a second of arithmetic, and a slider that makes one must not freeze. */
import { answerWith } from './answer.ts';
import { figureOf } from './figure.ts';
import { completed } from './completed.ts';

answerWith((wanted) => completed(figureOf(wanted.look), wanted));
