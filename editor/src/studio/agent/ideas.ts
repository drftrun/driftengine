/**
 * Prompts that make whole games: a genre, a place, somebody, something wanted and something in the way.
 *
 * Put together from lists that fit one another, so every press is another game and each of them reads like somebody
 * thought of it. People keep their own beside them.
 */
import type { Library } from '../store/library.ts';

export interface Genre {
  readonly id: string;
  readonly name: string;
  readonly places: readonly string[];
  readonly people: readonly string[];
  readonly wants: readonly string[];
  readonly troubles: readonly string[];
  readonly turns: readonly string[];
  /** What the game has to have to be one of these, said to the agent. */
  readonly has: string;
}

export const GENRES: readonly Genre[] = [
  {
    id: 'adventure',
    name: 'Adventure',
    places: [
      'a chain of small islands at low tide',
      'an orchard the sea has half taken',
      'a hill town of white stairs, at noon',
      'a frozen lake with a forest on three sides',
      'the roofs of a market city before dawn',
      'a valley of giant mushrooms after rain',
      'a glass greenhouse as big as a village',
    ],
    people: [
      'a lighthouse keeper',
      'a boy with a paper lantern',
      'a retired postwoman',
      'a small copper robot',
      'an apprentice cartographer',
      'a fox who thinks she is a knight',
    ],
    wants: [
      'gather nine drops of lamp oil',
      'find the seven bells the storm took',
      'bring five lost goats home',
      'collect the pieces of a torn map',
      'light every hearth before the snow comes',
    ],
    troubles: [
      'shadows that follow whoever carries light',
      'crabs that steal what is put down',
      'a fog that rises a little every minute',
      'guards who walk the same streets all night',
      'a river that can only be crossed in three places',
    ],
    turns: [
      'the last one is somewhere that was in view from the start',
      'the thing that chased you was bringing you home',
      'the way back is not the way there',
      'what you gathered opens a place nobody mentioned',
    ],
    has: 'Third person, a camera that orbits, a world to walk round freely, things to gather with a count on the screen, at least one enemy that chases or patrols, three short lines from somebody who lives there, and a goal in view from the start.',
  },
  {
    id: 'platformer',
    name: 'Platformer',
    places: [
      'a clock tower from the inside',
      'kites tied together over a canyon',
      'the rigging of a sunken ship',
      'a bakery for giants',
      'steps of cloud above a sleeping city',
      'a tree so tall it has its own weather',
    ],
    people: [
      'a button that rolled off a coat',
      'a chimney sweep',
      'a frog in a red scarf',
      'a paper astronaut',
      'a very small dragon',
    ],
    wants: [
      'reach the bell at the top',
      'catch the kite that got away',
      'carry a spark to the lamp at the top',
      'get home before the last hour strikes',
    ],
    troubles: [
      'platforms that fall a moment after they are stood on',
      'gears that turn the floor over',
      'a wind that blows one way and then the other',
      'spikes that come up on the beat',
    ],
    turns: [
      'the last jump is down',
      'halfway up, the way changes direction',
      'the moving thing you feared is the ride up',
    ],
    has: 'Jumps that can all be made, a double jump, moving platforms that carry the player, at least two checkpoints, coins off the straight way, a spring, and a clock on the screen.',
  },
  {
    id: 'shooter',
    name: 'Arena',
    places: [
      'a factory floor at night',
      'a drained swimming pool full of vines',
      'the deck of a ship in a thunderstorm',
      'a chessboard the size of a square',
      'a car park on the roof of the world',
    ],
    people: [
      'the last night guard',
      'a gardener with a seed cannon',
      'a toy soldier who came out of the box wrong',
      'a pizza courier with one very good slingshot',
    ],
    wants: [
      'last until the lights come back on',
      'switch off thirty robots',
      'keep one small tree alive until morning',
      'hold the bridge for three minutes',
    ],
    troubles: [
      'machines that wake one corner at a time',
      'weeds that split in two',
      'ghosts who only move while unseen',
      'one enormous slow thing that never stops coming',
    ],
    turns: [
      'every tenth one drops something that helps',
      'the floor changes halfway through',
      'the last one is not an enemy',
    ],
    has: 'Seen from above, waves that grow, three kinds of enemy with different speed, size and health, cover to move between, a health bar, a score that is saved, and things to pick up that heal.',
  },
  {
    id: 'driving',
    name: 'Driving',
    places: [
      'a salt flat at sunset',
      'a mountain road after the first snow',
      'a desert with one long straight and no end',
      'a seaside town with the streets closed for the day',
      'a forest road in the rain, at night',
    ],
    people: [
      'a rural doctor',
      'two brothers with one car',
      'a delivery driver on her last day',
      'a retired champion and a very old engine',
    ],
    wants: [
      'deliver five parcels before dark',
      'pass ten gates against the clock',
      'reach the ferry before it leaves',
      'beat the time their father set',
    ],
    troubles: [
      'sheep',
      'a road that ice has bitten',
      'a storm that closes in from behind',
      'a bridge that is only half there',
    ],
    turns: [
      'the short way is through the river',
      'the last gate is the first one, the other way',
      'the clock was counting something else',
    ],
    has: 'A car on real suspension, followed from behind, gates or stops in an order the player can see ahead, a clock, hills, somewhere to jump, and a time worth beating.',
  },
  {
    id: 'fight',
    name: 'Versus fighter',
    places: [
      'a salt flat an hour after the rain',
      'the last carriage of a night train, with its sides off',
      'a drained swimming pool full of paper lanterns',
      'the roof of a noodle house in a thunderstorm',
      'a threshing floor at harvest',
      'a frozen harbour between two ships',
    ],
    people: [
      'a bell ringer who fights with her elbows',
      'a retired wrestler with a bakery to run',
      'two sisters who settle everything this way',
      'a courier who never uses his hands',
      'a monk on her first day out',
    ],
    wants: [
      'win back a name',
      'beat three champions before the sun is up',
      'find out which of them lied',
      'last two rounds against somebody who taught you everything',
    ],
    troubles: [
      'one of them only ever guards',
      'one of them is twice your size and slower than he looks',
      'one of them sweeps whoever stands still',
      'the last of them knows your favourite move',
    ],
    turns: [
      'the last one takes off the mask and is the first one you met',
      'the prize is a chair by the window',
      'the loser is who everybody remembers',
    ],
    has: 'Rounds between two fighters seen from the side, at least three opponents that look and fight differently, each in a place of their own and harder than the last, bars for health that empty towards the middle, the clock, the words of the match large on the screen, at least one set of moves written for this game, and a way for two people to play at one keyboard.',
  },
  {
    id: 'race',
    name: 'Street racing',
    places: [
      'a seafront that floods twice a day',
      'an old town of tram rails and arches, at two in the morning',
      'a mountain pass with one lamp at every bend',
      'a ring road round a city that is not finished',
      'a container port between shifts',
      'a desert town with one very long street',
    ],
    people: [
      'a driver with a borrowed car',
      'a night nurse on her way home',
      'a mechanic who was told it would never run again',
      'somebody who promised this was the last one',
    ],
    wants: [
      'win three laps against the five who own this road',
      'get your brother’s car back',
      'beat a ghost everybody has a story about',
      'be first to the bridge before it lifts',
    ],
    troubles: [
      'one of them never brakes where the others do',
      'a hairpin that everybody meets at once',
      'a road that is wet only under the trees',
      'a rival who waits for you to make a mistake',
    ],
    turns: [
      'the fast way was the inside lane all along',
      'the one who came last was the best driver there',
      'the sun comes up on the last lap',
    ],
    has: 'A road of ten points or more that comes back round, with a long straight, a fast bend and a hairpin, streets and lamps or hills and trees beside it, four or more rivals with cars and skills of their own, boost that fills while sliding, a camera close behind, and place, lap, time and speed on the screen.',
  },
  {
    id: 'puzzle',
    name: 'Puzzle',
    places: [
      'a warehouse run by somebody very tidy',
      'a museum after closing',
      'a temple that was built as a joke',
      'the inside of a music box',
      'four rooms that cannot all be in one house',
    ],
    people: [
      'a night cleaner',
      'an inventor’s cat',
      'somebody who woke up in the wrong painting',
      'a courier with one box too many',
    ],
    wants: [
      'get out',
      'put every weight where it belongs',
      'make the machine play its tune',
      'open the door that has no handle',
    ],
    troubles: [
      'doors that shut when nobody stands on the plate',
      'a light that has to reach the far wall',
      'a floor that remembers where you walked',
      'crates that only move one way',
    ],
    turns: [
      'the way out was the first room',
      'the thing in the way is the thing that is needed',
      'the last room has no puzzle in it',
    ],
    has: 'Three rooms that each teach one idea and then bend it, loose crates and plates, doors that open on a timeline, no way to be stuck for good, and a hint after a minute.',
  },
  {
    id: 'story',
    name: 'Story',
    places: [
      'a path home through a pine wood, at night',
      'a hotel by a winter sea',
      'a train that stops at a station on no map',
      'a house where one family lived for a hundred years',
      'an allotment on the edge of a city, over one year',
    ],
    people: [
      'somebody coming back after a long time',
      'a daughter with a set of keys',
      'the last guest',
      'a watchman on his first night',
    ],
    wants: [
      'light the four lanterns',
      'find out who leaves the flowers',
      'return five things to where they belong',
      'say goodbye properly',
    ],
    troubles: [
      'a storm that puts the lamps out again',
      'a door that is only open when nobody looks at it',
      'a voice that knows your name',
      'very little time before the train leaves',
    ],
    turns: [
      'the house was never empty',
      'it was you who asked to be brought here',
      'the last thing to return was kept in your pocket',
      'somebody has been walking ahead all along, lighting the way',
    ],
    has: 'First person, slow, with five to eight things to use or read, words that are short and never explain too much, light that leads the way, wind and far sounds, and an end that changes what the beginning meant.',
  },
  {
    id: 'side',
    name: 'Side-scroller',
    places: [
      'a paper coast',
      'a city of washing lines',
      'the back of a sleeping whale',
      'an autumn that goes on for ever',
      'a desk at midnight, seen from the desk',
    ],
    people: [
      'a red pencil',
      'a snail in a hurry',
      'a child in a raincoat',
      'a spark that got away',
    ],
    wants: [
      'catch a kite',
      'get the letter to the post in time',
      'reach the sea',
      'bring back twelve lost buttons',
    ],
    troubles: [
      'scissors',
      'rising water',
      'gulls who take whatever shines',
      'drips that come down on the beat',
    ],
    turns: [
      'the far hills were the next level',
      'the end is a jump into the picture behind',
      'the thing you ran from was the wind',
    ],
    has: 'Seen from the side, a strong picture with few colours, hills or houses behind at different depths, ledges off the straight way, three lives, enemies that patrol, and twelve things to collect.',
  },
  {
    id: 'cosy',
    name: 'Cosy',
    places: [
      'a pond with one lily for every friend',
      'a tea house on stilts',
      'a garden between two motorways',
      'a beach where bottles wash up',
      'an island with four seasons at once',
    ],
    people: [
      'a heron who keeps a shop',
      'somebody on their first week off in years',
      'a hedgehog with a wheelbarrow',
      'a beekeeper',
    ],
    wants: [
      'plant the whole garden',
      'send back every message in a bottle',
      'cook for a guest who never says when',
      'hear all six songs of the frogs',
    ],
    troubles: [
      'rain at the wrong moment',
      'a goose with opinions',
      'a wind that moves things in the night',
      'bees who must be asked first',
    ],
    turns: [
      'the garden, seen from the hill, is a picture',
      'the guest was there the whole time',
      'nothing has to be finished',
    ],
    has: 'Nothing that hurts and no way to lose, a day that goes by slowly from morning to night, small sounds, things that bloom or light up when tended, and a place to sit and look at it all at the end.',
  },
];

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;
const capital = (text: string): string => (text[0]?.toUpperCase() ?? '') + text.slice(1);

/** A whole prompt of a genre, another one every time. */
export function idea(genre: Genre = pick(GENRES)): string {
  return `${capital(genre.name)}. The place is ${pick(genre.places)}. You are ${pick(genre.people)}, and you have to ${pick(genre.wants)}. What is in the way: ${pick(genre.troubles)}. And at the end, ${pick(genre.turns)}.

Give it a name of its own. ${genre.has} Choose three or four colours that belong together and an hour of the day that suits it. Make it winnable in three to five minutes, and check that it is.`;
}

export interface OwnPrompt {
  readonly name: string;
  readonly text: string;
}

/** Where somebody's own prompts are when they are not only in this browser. */
export interface PromptShelf {
  load(): Promise<readonly OwnPrompt[]>;
  save(prompts: readonly OwnPrompt[]): Promise<void>;
}

const KEPT = 'prompts';
let shelf: PromptShelf | null = null;

/** Keep them with a person and not with a browser, from now on. */
export const keepPromptsOn = (one: PromptShelf): void => void (shelf = one);

/** The ones kept in this browser before anybody signed in go along the first time, and are then in one place. */
export async function ownPrompts(library: Library): Promise<readonly OwnPrompt[]> {
  const here = (await library.recall<readonly OwnPrompt[]>(KEPT)) ?? [];
  if (shelf === null) return here;
  const there = await shelf.load().catch(() => null);
  if (there === null || here.length === 0) return there ?? here;
  const all = [...there, ...here.filter((one) => !there.some((other) => other.text === one.text))];
  await shelf.save(all);
  await library.keep(KEPT, []);
  return all;
}

export const keepPrompts = (library: Library, prompts: readonly OwnPrompt[]): Promise<void> =>
  shelf === null ? library.keep(KEPT, prompts) : shelf.save(prompts);
