/** What somebody is given once they are made, wherever that was: what hangs of what they wear, and that they are solid where that is asked. */
import { drapeOf } from './drape.ts';
import type { Figure } from './figure.ts';
import { solidOf } from './solid.ts';
import type { Wanted } from './wanted.ts';

export function completed(figure: Figure, { solid, look }: Pick<Wanted, 'solid' | 'look'>): Figure {
  const drape = drapeOf(figure, look);
  return {
    ...figure,
    ...(solid === true ? { solid: solidOf(figure) } : {}),
    ...(drape === null ? {} : { drape }),
  };
}
