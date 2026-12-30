/** What somebody looks like, as the numbers and colours a person sets. */
import type { Features } from './real/named.ts';
export const HAIR = [
  'none',
  'buzz',
  'short',
  'swept',
  'curly',
  'long',
  'ponytail',
  'bun',
  'crest',
] as const;
export const TOPS = ['none', 'vest', 'tshirt', 'shirt', 'jacket', 'coat', 'plates'] as const;
export const BOTTOMS = ['trousers', 'loose', 'shorts', 'skirt', 'none'] as const;
export const SHOES = ['trainers', 'boots', 'none'] as const;
export const HANDS = ['bare', 'gloves', 'mitts'] as const;
export const HEADWEAR = ['none', 'cap', 'hat', 'helmet', 'band'] as const;

export const BODIES = ['simple', 'real'] as const;

export interface Look {
  /** Made of simple shapes, or a real person's body and face. */
  readonly body: (typeof BODIES)[number];
  /** Whose face a real one has: each number is somebody else, and 0 is the average of everybody. */
  readonly face: number;
  /** And what of it is otherwise, by name: `{ noseLong: 1, jawWide: -0.5 }`. 1 is as much as people mostly differ. A real one's: see `FEATURES`. */
  readonly features?: Features;
  readonly height: number;
  /** 0 is thin and 1 is heavy. */
  readonly build: number;
  readonly muscle: number;
  /** 0 is straight from the shoulders down, 1 has a waist, hips and a bust. */
  readonly figure: number;
  readonly shoulders: number;
  readonly legs: number;
  readonly arms: number;
  readonly head: number;
  readonly skin: string;
  readonly eyes: string;
  readonly hair: (typeof HAIR)[number];
  readonly hairColor: string;
  /** How much of it there is, how long it is for its cut, and how much lighter it is at the tips. A real person's. */
  readonly hairFullness: number;
  readonly hairLength: number;
  readonly hairTips: number;
  /** How freely every lock swings at the least, from 0, which is as the cut has it. */
  readonly hairSwing: number;
  readonly beard: boolean;
  readonly top: (typeof TOPS)[number];
  readonly topColor: string;
  readonly bottoms: (typeof BOTTOMS)[number];
  readonly bottomsColor: string;
  /** What a long coat or a skirt is made of, which hangs then as that cloth does, or `legs` where it is moved with them. See `drape.ts`. */
  readonly hangs: string;
  readonly shoes: (typeof SHOES)[number];
  readonly shoesColor: string;
  readonly hands: (typeof HANDS)[number];
  readonly handsColor: string;
  readonly headwear: (typeof HEADWEAR)[number];
  readonly headwearColor: string;
  /** The belt, the stripe and the trim. */
  readonly accent: string;
}

export const ORDINARY: Look = {
  body: 'simple',
  face: 1,
  height: 1.75,
  build: 0.35,
  muscle: 0.4,
  figure: 0.2,
  shoulders: 1,
  legs: 1,
  arms: 1,
  head: 1.12,
  skin: '#c98d66',
  eyes: '#4a6f8a',
  hair: 'short',
  hairColor: '#2b1d14',
  hairFullness: 1,
  hairLength: 1,
  hairTips: 0.25,
  hairSwing: 0,
  beard: false,
  top: 'tshirt',
  topColor: '#3f6ea8',
  bottoms: 'trousers',
  bottomsColor: '#2d3340',
  hangs: 'legs',
  shoes: 'trainers',
  shoesColor: '#e8e6e0',
  hands: 'bare',
  handsColor: '#2b2b30',
  headwear: 'none',
  headwearColor: '#8d2f2f',
  accent: '#d9b44a',
};

/** A person's look from their component's settings: each that is not said, as it ordinarily is. */
export function lookFrom(data: Readonly<Record<string, unknown>>): Look {
  return Object.fromEntries(
    Object.keys(ORDINARY).map((name) => [name, data[name] ?? ORDINARY[name as keyof Look]]),
  ) as unknown as Look;
}

/** How a person looks, from whatever of it is said: the rest of them is ordinary. The fields are those of a game's `person`. */
export const personLook = (said: Partial<Look> = {}): Look => lookFrom(said);
