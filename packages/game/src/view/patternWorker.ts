/** `patternOf` off the page's thread: a surface is a fifth of a second of arithmetic. */
import type { PatternName } from '../project/patternNames.ts';
import { patternOf } from './patterns.ts';
import type { Pattern } from './patterns.ts';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<PatternName>) => void) | null;
  postMessage(made: Pattern): void;
};

scope.onmessage = (event) => scope.postMessage(patternOf(event.data));
