/** Bodies, made in workers: one is half a second of arithmetic. Simple people and real ones each have their own. */
import { WorkPool } from '../view/workPool.ts';
import type { Figure } from './figure.ts';
import { makeFigure } from './make.ts';
import type { Wanted } from './wanted.ts';

export interface FigureMaker {
  make(wanted: Wanted): Promise<Figure>;
  dispose(): void;
}

export function figureMaker(): FigureMaker {
  const simple = new WorkPool<Wanted, Figure>(
    // platform: browser default — without one a body is made on the thread that asked
    () => new Worker(new URL('./figureWorker.ts', import.meta.url), { type: 'module' }),
    makeFigure,
  );
  const real = new WorkPool<Wanted, Figure>(
    // platform: browser default — as above
    () => new Worker(new URL('./realFigureWorker.ts', import.meta.url), { type: 'module' }),
    makeFigure,
  );
  return {
    make: (wanted) => (wanted.look.body === 'real' ? real : simple).make(wanted),
    dispose: () => {
      simple.dispose();
      real.dispose();
    },
  };
}
