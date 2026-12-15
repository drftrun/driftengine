/** The games the first page shows: what is said, what each word brings, who plays it, and from where it is seen. */
import { NO_INPUT, towards } from '@driftengine/game';
import type { InputFrame, Play, ProjectData, Thing } from '@driftengine/game';
import { TEMPLATES } from '../templates/index.ts';
import type { Act } from './reel.ts';
import { WORDS } from './words.ts';

type V = readonly [number, number, number];
/** Where it is seen from, what is looked at, and how wide. */
export interface Shot {
  readonly from: V;
  readonly to: V;
  readonly wide: number;
}

export interface Scene extends Act {
  readonly make: () => ProjectData;
  /** Said to the run once it stands, before anything has come. */
  readonly ready?: (play: Play) => void;
  /** The air before any word changed it. */
  readonly air: Readonly<Record<string, number>>;
  readonly drive: (play: Play) => InputFrame;
  /** `seconds` since the act began. */
  readonly shot: (seen: Seen, seconds: number) => Shot;
}

const made = (id: string): ProjectData =>
  (TEMPLATES.find((one) => one.id === id) as (typeof TEMPLATES)[number]).make();

/** Take the player's own hands off one of their components, once everybody is in their place, so that it plays itself. */
const alone =
  (type: string, change: Record<string, string | number>) =>
  (play: Play): void => {
    Object.assign(play.find('player')?.components.get(type) ?? {}, change);
  };

/** The stick towards the nearest of the things that are left to take, or towards a place once none are. */
function gathering(play: Play, prefix: string, after?: V): InputFrame {
  const player = play.firstTagged('player');
  if (player === undefined) return NO_INPUT;
  let best: Thing | undefined;
  let near = Infinity;
  for (const one of play.having('pickup')) {
    if (!one.id.startsWith(prefix) || one.gone || !one.shown || one.y > player.y + 2) continue;
    const far = Math.hypot(one.x - player.x, one.z - player.z);
    if (far < near) [best, near] = [one, far];
  }
  const to = best === undefined ? after : ([best.x, best.y, best.z] as V);
  const way = to === undefined ? null : towards(play, player, to[0], to[2]);
  return way === null ? NO_INPUT : { ...NO_INPUT, sticks: { [way.name]: way.stick } };
}

/** A run as it is seen between two steps, for whoever holds the camera. */
export class Seen {
  alpha = 1;
  constructor(readonly play: Play) {}

  /** A number of a thing's matrix, between where it was and where it is. */
  private of(thing: Thing, i: number): number {
    const [was, now] = [thing.before[i] as number, thing.node.worldMatrix[i] as number];
    return was + (now - was) * this.alpha;
  }

  at(id = 'player'): V {
    const thing = this.play.find(id);
    return thing === undefined
      ? [0, 0, 0]
      : [this.of(thing, 12), this.of(thing, 13), this.of(thing, 14)];
  }

  /** A place from whoever is played, in their own ways: to the side, up, and back. */
  behind(side: number, up: number, back: number): V {
    const player = this.play.find('player');
    if (player === undefined) return [0, 2, 6];
    const [x, y, z] = this.at();
    const [sx, sz] = [this.of(player, 0), this.of(player, 2)];
    const [fx, fz] = [this.of(player, 8), this.of(player, 10)];
    return [x + sx * side - fx * back, y + up, z + sz * side - fz * back];
  }
}

export const SCENES: readonly Scene[] = [
  {
    id: 'keeper',
    words: WORDS.keeper,
    make: () => made('keeper'),
    air: { hour: 19.05, fog: 0.04 },
    cues: [
      { after: 'A lighthouse', things: ['rock*', 'lighthouse'], over: 0.35, long: 1.3 },
      { after: 'keeper rows', things: ['player'], way: 'drop', long: 0.9 },
      { after: 'islands', things: ['west*', 'east*', 'north*', 'far*'], over: 0.7, long: 1.1 },
      { after: 'at dusk', world: { hour: 20.15 }, long: 2.2 },
      { after: 'lamp oil', things: ['barrel-*'], way: 'pop', over: 0.5, long: 0.7 },
      { after: 'the fog', world: { fog: 0.34 }, long: 4 },
    ],
    drive: (play) => gathering(play, 'barrel', [0, 0, -18]),
    shot: (seen, seconds) => {
      const [x, , z] = seen.at();
      const turn = 0.62 - seconds * 0.028;
      return {
        from: [x + Math.sin(turn) * 11, 2.7 + seconds * 0.06, z + Math.cos(turn) * 11],
        to: [x * 0.6 - 1, 3.1, z - 12],
        wide: 50,
      };
    },
  },
  {
    id: 'neon',
    words: WORDS.neon,
    make: () => made('neon'),
    ready: alone('vehicle', { control: 'rival', skill: 0.86 }),
    air: { hour: 19.3 },
    cues: [
      { after: 'A street', things: ['road'], long: 0.8 },
      { after: 'race', things: ['player'], way: 'drop', long: 0.8 },
      { after: 'a city', things: ['street'], long: 1.7 },
      { after: 'midnight', world: { hour: 23 }, long: 1.6 },
      { after: 'five rivals', things: ['rival-*'], way: 'drop', over: 0.5, long: 0.7 },
    ],
    drive: () => NO_INPUT,
    shot: (seen, seconds) => {
      const part = Math.min(1, seconds / 12);
      return {
        from: seen.behind(2.2 - part * 3.4, 2.5 - part * 0.9, 8.4 - part * 1.6),
        to: seen.behind(0.2, 1.5, -14),
        wide: 58,
      };
    },
  },
  {
    id: 'dusk',
    words: WORDS.dusk,
    make: () => made('dusk'),
    ready: alone('fighter', { control: 'computer', level: 4 }),
    air: { hour: 16.2 },
    cues: [
      { after: 'Two fighters', things: ['player', 'foe'], way: 'drop', over: 0.25, long: 0.8 },
      {
        after: 'a ring',
        things: ['deck', 'edge', 'mark', 'post-*', 'lamp-*'],
        over: 0.7,
        long: 0.7,
      },
      { after: 'over the water', things: ['gate-*', 'island*'], over: 0.4, long: 1.1 },
      { after: 'rounds', world: { hour: 18.5 }, long: 3 },
    ],
    drive: () => NO_INPUT,
    shot: (seen, seconds) => {
      const [x, , z] = seen.at();
      const [fx, , fz] = seen.at('foe');
      const middle: V = [(x + fx) / 2, 1.15, (z + fz) / 2];
      const turn = -0.5 + seconds * 0.045;
      return {
        from: [middle[0] + Math.sin(turn) * 5.4, 1.5, middle[2] + Math.cos(turn) * 5.4],
        to: middle,
        wide: 42,
      };
    },
  },
  {
    id: 'garden',
    words: WORDS.garden,
    make: () => made('garden'),
    air: { hour: 10 },
    cues: [
      { after: 'An island', things: ['beach', 'island', 'grass', 'flowers'], over: 0.2, long: 1 },
      {
        after: 'full of',
        things: ['trees', 'tower-*', 'steps', 'ledge*', 'pond*', 'fire'],
        over: 0.6,
      },
      { after: 'stars', things: ['star-*'], way: 'pop', over: 0.7, long: 0.6 },
      { after: 'gather', things: ['player'], way: 'drop', long: 0.8 },
      {
        after: 'beetles',
        things: ['beetle-1', 'beetle-2', 'beetle-3'],
        way: 'drop',
        over: 0.4,
        long: 0.7,
      },
      { after: 'near', world: { hour: 17.4 }, long: 3.5 },
    ],
    drive: (play) => gathering(play, 'star'),
    shot: (seen, seconds) => {
      const [x, y, z] = seen.at();
      const turn = 0.5 + seconds * 0.04;
      return {
        from: [x + Math.sin(turn) * 8, y + 3.2, z + Math.cos(turn) * 8],
        to: [x * 0.7, y + 1.4, z - 4],
        wide: 50,
      };
    },
  },
];
