/** A boat's size, which what draws it, what rides it and what it collides as all read. */
import type { Thing } from './thing.ts';

/** Length, breadth and depth from keel to gunwale, whole. */
export function boatSize(thing: Thing): readonly [number, number, number] {
  return [
    thing.number('boat', 'length') || 4,
    thing.number('boat', 'beam') || 1.5,
    thing.number('boat', 'depth') || 0.7,
  ];
}
