/** The games the studio starts people with. Each one can be won, and a test plays every one of them. */
import { createProject } from '@driftengine/game';
import { arena } from './arena.ts';
import { crates } from './crates.ts';
import { dusk } from './dusk.ts';
import { garden } from './garden.ts';
import { harbour } from './harbour.ts';
import type { Template } from './kit.ts';
import { keeper } from './keeper.ts';
import { lanterns } from './lanterns.ts';
import { neon } from './neon.ts';
import { paper } from './paper.ts';
import { rally } from './rally.ts';
import { steps } from './steps.ts';

export type { Template } from './kit.ts';

/** Said where one of these plays behind the first page, so nobody takes it, or the rest of them, for what a person made. */
export const BY_AI =
  'The games in the background and the ones by DriftEngine were made entirely by AI, with no human in the loop, and may contain errors.';

export const TEMPLATES: readonly Template[] = [
  {
    id: 'garden',
    name: 'Star Garden',
    genre: 'Adventure',
    about: 'Explore an island, gather, climb, keep away from what chases you',
    make: garden,
  },
  {
    id: 'steps',
    name: 'Cloud Steps',
    genre: 'Platformer',
    about: 'Moving platforms, springs, double jumps and checkpoints',
    make: steps,
  },
  {
    id: 'arena',
    name: 'Night Shift',
    genre: 'Arena shooter',
    about: 'Seen from above, with waves, a bench that makes parts of their scrap, and a saved best',
    make: arena,
  },
  {
    id: 'harbour',
    name: 'Dock Nine',
    genre: 'Shooter',
    online: 8,
    about: 'Over the shoulder in a container yard, alone against guards or with seven others',
    make: harbour,
  },
  {
    id: 'rally',
    name: 'Hill Rally',
    genre: 'Driving',
    about: 'A car on real suspension, gates in order and a clock',
    make: rally,
  },
  {
    id: 'dusk',
    name: 'Dusk Ring',
    genre: 'Versus fighter',
    about:
      'Three fights in a ring over the water, rounds, strings and throws, or two at one keyboard',
    make: dusk,
  },
  {
    id: 'neon',
    name: 'Neon Mile',
    genre: 'Street racing',
    about: 'A city circuit at night, five rivals, boost and a hairpin',
    make: neon,
  },
  {
    id: 'keeper',
    name: 'The Keeper',
    genre: 'Adventure',
    about: 'Row between islands at dusk, gather lamp oil, and be home before the fog',
    make: keeper,
  },
  {
    id: 'crates',
    name: 'The Weight Room',
    genre: 'Puzzle',
    about: 'Push crates on plates, a door on a timeline, and one script',
    make: crates,
  },
  {
    id: 'lanterns',
    name: 'The Last Lantern',
    genre: 'Story',
    about: 'First person at night, things to use, and words to read',
    make: lanterns,
  },
  {
    id: 'paper',
    name: 'Paper Coast',
    genre: 'Side-scroller',
    about: 'A 2D run and jump, made of 3D paper',
    make: paper,
  },
  {
    id: 'empty',
    name: 'Empty',
    genre: 'From nothing',
    about: 'A floor, somebody to walk on it, and a camera',
    make: () => createProject('My game'),
  },
];
