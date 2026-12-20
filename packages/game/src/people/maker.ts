/** Bodies, made in workers: one is half a second of arithmetic. */
import { WorkPool } from '../view/workPool.ts';
import type { Figure } from './figure.ts';
import { makeFigure } from './make.ts';
import type { Wanted } from './make.ts';

export const figureMaker = (): WorkPool<Wanted, Figure> =>
  new WorkPool(
    // platform: browser default — without one a body is made on the thread that asked
    () => new Worker(new URL('./figureWorker.ts', import.meta.url), { type: 'module' }),
    makeFigure,
  );
