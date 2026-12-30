import type * as Game from '@driftengine/game';
import { Refusal } from '../task.ts';

/** What makes people is in the package that makes games, which most projects have no use for otherwise. */
export const maker = async (): Promise<typeof Game> => {
  try {
    return await import('@driftengine/game');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') throw error;
    throw new Refusal('People are made by @driftengine/game, which is not here', {
      fix: 'npm install --save-dev @driftengine/game',
    });
  }
};
