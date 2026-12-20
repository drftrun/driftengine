/** Everything that is written on a part and in it, in the order it is laid out: what a screen reader says of it. */
import type { Part } from './parts.ts';

export function wordsOf(part: Part): string {
  if (part.ui.hidden) return '';
  const said = [part.text?.words.text ?? '', ...part.parts.map(wordsOf)];
  return said.filter((one) => one !== '').join(' ');
}
