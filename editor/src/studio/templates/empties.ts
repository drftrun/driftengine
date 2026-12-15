/** Where somebody begins who wants no game of ours: a sky with nothing under it, or a floor and one way of moving on it. */
import { createProject } from '@driftengine/game';
import type { ComponentData, EntityData, ProjectData } from '@driftengine/game';
import type { IconName } from '../ui/icons.ts';
import { EMPTY_NAMES } from './emptyNames.ts';
import type { EmptyName } from './emptyNames.ts';
import { thing } from './kit.ts';

export interface Empty {
  readonly id: EmptyName;
  readonly name: string;
  readonly about: string;
  readonly icon: IconName;
  readonly make: () => ProjectData;
}

const NAME = 'My game';

/** The usual empty game with things of it put in another's place. Null takes one away. */
function floorWith(changes: Readonly<Record<string, EntityData | null>>): ProjectData {
  const made = createProject(NAME);
  const main = made.scenes['main'];
  if (main === undefined) return made;
  const entities = Object.fromEntries(
    Object.entries({ ...main.entities, ...changes }).filter(
      (one): one is [string, EntityData] => one[1] !== null,
    ),
  );
  return { ...made, scenes: { main: { ...main, entities } } };
}

const camera = (held: ComponentData): EntityData => thing('Camera', [0, 5, 9], { camera: held });

const MADE: readonly Pick<Empty, 'id' | 'icon' | 'make'>[] = [
  {
    id: 'walk',
    icon: 'person',
    make: () => createProject(NAME),
  },
  {
    id: 'first',
    icon: 'eye',
    make: () => floorWith({ camera: camera({ kind: 'first', height: 1.6, fov: 70 }) }),
  },
  {
    id: 'top',
    icon: 'nearer',
    make: () => floorWith({ camera: camera({ kind: 'top', distance: 15, fov: 55 }) }),
  },
  {
    id: 'side',
    icon: 'wide',
    make: () =>
      floorWith({
        ground: thing('Ground', [12, -0.5, 0], {
          shape: { size: [40, 1, 4], color: '#7c9a63' },
          body: {},
        }),
        player: thing(
          'Player',
          [0, 0, 0],
          { person: {}, character: { moves: 'side' } },
          { tags: ['player'], rotation: [0, 90, 0] },
        ),
        camera: camera({ kind: 'side', distance: 14, height: 3, fov: 45 }),
      }),
  },
  {
    id: 'car',
    icon: 'car',
    make: () =>
      floorWith({
        ground: thing('Ground', [0, -0.5, 0], {
          shape: { size: [400, 1, 400], color: '#7c9a63' },
          body: { friction: 0.95 },
        }),
        player: thing('Car', [0, 1, 0], { car: {}, vehicle: {} }, { tags: ['player'] }),
        camera: camera({ kind: 'follow', behind: true, distance: 7.5, height: 2.7 }),
      }),
  },
  {
    id: 'nothing',
    icon: 'plain',
    make: () => floorWith({ ground: null, player: null, camera: camera({ kind: 'still' }) }),
  },
];

export const EMPTIES: readonly Empty[] = MADE.map((one) => {
  const [name, about] = EMPTY_NAMES[one.id];
  return { ...one, name, about };
});
