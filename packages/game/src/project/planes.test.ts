/** Faces that share a plane, which no still picture shows and every moving camera does. */
import { describe, expect, it } from 'vitest';

import { sharedPlanes } from './planes.ts';
import type { EntityData, Triple } from './types.ts';

const box = (
  position: Triple,
  size: Triple,
  color: string,
  more: Partial<EntityData> = {},
): EntityData => ({ name: color, position, components: { shape: { size, color } }, ...more });
const pairs = (entities: Record<string, EntityData>): string[] =>
  sharedPlanes(entities, ['here']).map((one) => `${one.path.at(-1)}: ${one.message}`);

const WALL = box([0, 1.5, 0], [8, 3, 0.5], 'grey');

describe('faces in one plane', () => {
  it('FINDS A DOOR AS HIGH AS THE WALL IT STANDS IN, and says where', () => {
    const [said, ...rest] = pairs({ wall: WALL, door: box([0, 1.5, 0], [2, 3, 0.36], 'blue') });
    expect(rest).toEqual([]);
    expect(said).toContain('door: blue and grey (wall) have faces in one plane');
    expect(said).toContain('at y 3,');
    expect(pairs({ wall: WALL, door: box([0, 1.48, 0], [2, 2.96, 0.36], 'blue') })).toEqual([]);
  });

  it('FINDS ONE THAT IS TURNED BY A QUARTER AND HANGS FROM ANOTHER', () => {
    const found = pairs({
      wall: WALL,
      room: { name: 'Room', position: [1, 0, 0], rotation: [0, 90, 0] },
      /* Its long side runs along z in the room, and so along x in the world, flush with the wall's front. */
      shelf: box([-0.15, 1, 0], [0.2, 0.1, 2], 'oak', { parent: 'room' }),
    });
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('at z 0.25,');
  });

  it('FINDS THEM IN A GATE TURNED ANY WAY, whose parts are square to each other and not to the world', () => {
    const found = pairs({
      gate: { name: 'Gate', position: [18, 0, 60], rotation: [0, 33, 0] },
      post: box([4.6, 3, 0], [0.4, 6, 0.4], 'steel', { parent: 'gate' }),
      banner: box([0, 5.8, 0], [9.6, 0.7, 0.3], 'orange', { parent: 'gate' }),
    });
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('at x 4.8 from Gate,');
  });

  it('lets go what nobody can see: the same look, a floor under a box, two that only touch, one that moves', () => {
    expect(pairs({ wall: WALL, more: box([4, 1.5, 0], [2, 3, 0.5], 'grey') })).toEqual([]);
    const floor = box([0, -0.5, 0], [20, 1, 20], 'green');
    expect(pairs({ floor, wall: WALL })).toEqual([]);
    expect(pairs({ wall: WALL, next: box([5, 1.5, 0], [2, 3, 0.5], 'red') })).toEqual([]);
    const spin = box([0, 1.5, 0], [2, 3, 0.36], 'blue');
    spin.components = { ...spin.components, motion: {} };
    expect(pairs({ wall: WALL, spin })).toEqual([]);
  });
});
