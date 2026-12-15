/**
 * What stands still and what moves, told apart for the lamps.
 *
 * A lamp keeps the shadows of what stands still, and draws those of what moves again every frame and for the nearest lamps
 * only. So a wall has to be among the first and somebody walking among the second, and a door is of the first until the
 * moment it opens: then it is of the second for good, and what was kept is drawn again without it.
 */
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { moved } from './placing.ts';

/** Which casters are wanted: all of them, for the sun, or one of the two halves, for a lamp. */
export type Casting = 'all' | 'still' | 'roaming';

export const wanted = (casting: Casting, roaming: boolean): boolean =>
  casting === 'all' || (casting === 'roaming') === roaming;

/** Made to move, so never worth keeping the shadow of. */
const MOVERS = [
  'character',
  'vehicle',
  'motion',
  'held',
  'fighter',
  'person',
  'mind',
  'life',
  'pickup',
] as const;

export function roams(thing: Thing): boolean {
  if (thing.memory.has('roams')) return true;
  const { components } = thing;
  const body = components.get('body');
  const kind = body === undefined ? '' : thing.text('body', 'kind');
  if (kind !== 'loose' && kind !== 'moved' && !MOVERS.some((name) => components.has(name)))
    return thing.parent !== undefined && roams(thing.parent);
  thing.memory.set('roams', true);
  return true;
}

/** Take note of a thing that has moved though nothing said that it would. Says whether that is news. */
export function noticed(thing: Thing): boolean {
  if (thing.memory.has('roams') || !moved(thing)) return false;
  thing.memory.set('roams', true);
  return true;
}

const STANDING = ['shape', 'model', 'terrain', 'road', 'buildings', 'scatter'] as const;

export class Still {
  private known = 0;
  private last: Play | null = null;

  /**
   * Whether what stands still is not what it was a frame ago: something came, went, was hidden, set out, was put somewhere
   * else at once, or was cut another way. `read` is how many models have been read, since one that arrives stands where nothing did.
   */
  changed(play: Play, read: number): boolean {
    let sum = read * 7919;
    for (const kind of STANDING)
      for (const thing of play.having(kind)) {
        if (!thing.shown) continue;
        if (noticed(thing) || roams(thing)) continue;
        /* A colour that changes casts no other shadow. What is drawn from its numbers may be another shape altogether. */
        const look = kind === 'shape' || kind === 'model' ? 0 : thing.look;
        sum = (Math.imul(sum, 31) + thing.serial * 13 + look + thing.node.worldRevision * 7) | 0;
      }
    const same = sum === this.known && play === this.last;
    this.known = sum;
    this.last = play;
    return !same;
  }
}

/** Everything in a scene that stands still and can be seen. */
export function standing(play: Play): Thing[] {
  return STANDING.flatMap((kind) => play.having(kind)).filter(
    (thing) => thing.shown && !roams(thing),
  );
}
