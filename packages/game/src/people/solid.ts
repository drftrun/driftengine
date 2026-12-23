/** A person as something solid, dressed as they are: what their hands are kept out of and laid on. Made where the person is, off the page's thread. */
import { bakeSolid } from '@driftengine/animation';
import type { BodySolid } from '@driftengine/animation';
import type { Figure } from './figure.ts';
import { JOINTS, PARENT, indexOf } from './rig.ts';

/** How fine, in metres. A person made here is no finer than this, and it is half the time of two thirds of it. */
const CELL = 0.012;

/** Their hair is not solid, since a hand goes through it, and what a real one has over a simple one is part of what it hangs from. */
export function solidOf({ mesh, real }: Figure): BodySolid {
  const parents = [
    ...PARENT,
    ...(real?.names ?? []).slice(JOINTS.length).map((name) => {
      const side = name.startsWith('left') ? 'left' : name.startsWith('right') ? 'right' : null;
      /* Fingers and thumbs, and then eyes and lids, whose names begin with a side as well. */
      return side === null || /eye|lid/i.test(name) ? indexOf('head') : indexOf(`${side}Fingers`);
    }),
  ];
  return bakeSolid([mesh], { cell: CELL, parts: JOINTS.map((_, j) => j), parents });
}
