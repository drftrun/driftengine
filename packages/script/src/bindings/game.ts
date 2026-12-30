/**
 * `drift/game` — a game being played, as a script reaches it: its variables, its messages, what is pressed, and
 * the things in it by name and by tag.
 *
 * The verbs are the ones the no-code rules have, under the same names where the language allows them, so a game
 * that outgrows a rule rewrites it and not the game. Where a thing stands and how fast it goes are not here: they
 * are components a script reads and writes (`Place`, `Velocity`), because a system that declares what it writes can
 * be checked and a function that reached in behind it could not.
 *
 * **The whole surface is a service**, and who runs the game supplies it. This package knows no game: it describes
 * the calls and forwards them, the way it does for a mixer or a headset.
 *
 * Deterministic but for what it asks of the outside, all of which the game keeps with its inputs: a button here is
 * the button of this step, and `chance` is counted from the game's seed.
 */
import type { Entity } from '@driftengine/entities';
import { type CapabilityDefinition, type CapabilityParam, defineCapability } from 'driftscript';

/** The name a script imports them by. */
export const GAME_MODULE = 'drift/game';

/** How the runtime represents an option. Matches what the compiler generates for `some`/`none`. */
type Option<T> = { readonly tag: 'some'; readonly value: T } | { readonly tag: 'none' };

/** What whoever runs the game supplies. An entity that has left the game is nothing to every one of these. */
export interface GameServices {
  find(id: string): Entity | null;
  first(tag: string): Entity | null;
  count(tag: string): number;
  has(thing: Entity, tag: string): boolean;
  tag(thing: Entity, tag: string, on: boolean): void;
  make(prefab: string, x: number, y: number, z: number): Entity | null;
  remove(thing: Entity): void;
  show(thing: Entity, shown: boolean): void;
  moveTo(thing: Entity, x: number, y: number, z: number): void;
  push(thing: Entity, x: number, y: number, z: number): void;
  hurt(thing: Entity, amount: number): void;
  touching(thing: Entity, tag: string): boolean;
  setting(thing: Entity, property: string): number;
  change(thing: Entity, property: string, value: number): void;
  number(variable: string): number;
  setNumber(variable: string, value: number): void;
  word(variable: string): string;
  setWord(variable: string, value: string): void;
  send(message: string): void;
  heard(message: string): boolean;
  pressed(action: string): boolean;
  held(action: string): boolean;
  stick(action: string, axis: 'x' | 'y'): number;
  chance(): number;
  seconds(): number;
  sound(name: string, volume: number): void;
  burst(kind: string, x: number, y: number, z: number): void;
  say(words: string, seconds: number): void;
  shake(strength: number, seconds: number): void;
  /** Show or hide one of the game's screens, or an item of the scene's, and whether one is shown. */
  screen(name: string, shown: boolean): void;
  screenShown(name: string): boolean;
  replay(seconds: number, speed: number): void;
  play(timeline: string): void;
  end(won: boolean, words: string): void;
  goTo(scene: string): void;
  /** Which version of the game this is, as its maker numbers it. */
  version(): string;
  /** Told, while somebody looks at a script drawn as nodes, that a step was come to and what something was. */
  watched(which: number, value?: number | string | boolean): void;
}

const thing: CapabilityParam = { name: 'thing', type: 'Entity' };
const named = (name: string): CapabilityParam => ({ name, type: 'String' });
const size = (name: string): CapabilityParam => ({ name, type: 'f32' });
const PLACE = [size('x'), size('y'), size('z')];

const define = (
  name: string,
  params: readonly CapabilityParam[],
  returns: string,
  effects: CapabilityDefinition['effects'],
  doc: string,
): CapabilityDefinition =>
  defineCapability({
    module: GAME_MODULE,
    name,
    signature: `fn(${params.map((one) => `${one.name}: ${one.type}`).join(', ')}) -> ${returns}`,
    params: [...params],
    returns,
    effects,
    deterministic: !effects.some((one) => one === 'input.read' || one === 'audio.write'),
    doc,
    implementation: `${GAME_MODULE}.${name}`,
  });

/* The game's own state is simulation, as the entity world is, so it carries that world's effects and not a scene's. */
const READ = ['ecs.read'] as const;
const WRITE = ['ecs.write'] as const;

/** What is said of the four that a script is given for as long as somebody watches it. */
const WATCHED =
  'Put in by the editor while a script is watched as nodes; one that is written has no use for it. ';

/** Every function of `drift/game`, as DriftScript is told of it. */
export const GAME_CAPABILITIES: readonly CapabilityDefinition[] = [
  define(
    'find',
    [named('id')],
    'Entity?',
    READ,
    'The thing with an id, the one its file calls it by. Absent where there is none, or it has gone.',
  ),
  define(
    'first',
    [named('tag')],
    'Entity?',
    READ,
    'The first thing with a tag that can be seen. `game.first("player")` is the player.',
  ),
  define('count', [named('tag')], 'i32', READ, 'How many things there are with a tag.'),
  define('has', [thing, named('tag')], 'bool', READ, 'Whether a thing has a tag.'),
  define('addTag', [thing, named('tag')], 'void', WRITE, 'Put a tag on a thing.'),
  define('dropTag', [thing, named('tag')], 'void', WRITE, 'Take a tag off a thing.'),
  define(
    'make',
    [named('prefab'), ...PLACE],
    'Entity?',
    WRITE,
    'Make a copy of a prefab, standing at a place the way it stands on its own grid. Absent where there is no prefab of that name.',
  ),
  define(
    'remove',
    [thing],
    'void',
    WRITE,
    'Take a thing out of the game at the end of this step, with what hangs from it.',
  ),
  define('show', [thing], 'void', WRITE, 'Show a hidden thing, which is solid again as well.'),
  define('hide', [thing], 'void', WRITE, 'Hide a thing. A hidden thing is not solid.'),
  define('moveTo', [thing, ...PLACE], 'void', WRITE, 'Put a thing somewhere at once, at rest.'),
  define(
    'push',
    [thing, ...PLACE],
    'void',
    WRITE,
    'Add to the speed of a loose thing or a character, in metres a second.',
  ),
  define(
    'hurt',
    [thing, size('amount')],
    'void',
    WRITE,
    'Take health from a thing that has some. Below zero heals it.',
  ),
  define(
    'touching',
    [thing, named('tag')],
    'bool',
    READ,
    'Whether a thing touches anything with a tag now. An empty tag is anything at all.',
  ),
  define(
    'setting',
    [thing, named('property')],
    'f32',
    READ,
    'A number a component holds, named as the editor names it: `light.strength`.',
  ),
  define(
    'change',
    [thing, named('property'), size('value')],
    'void',
    WRITE,
    'Change a number a component holds: `game.change(lamp, "light.strength", 0)`.',
  ),
  define(
    'number',
    [named('variable')],
    'f32',
    READ,
    'A variable of the game as a number. One that does not exist is 0.',
  ),
  define(
    'setNumber',
    [named('variable'), size('value')],
    'void',
    WRITE,
    'Put a number in a variable of the game.',
  ),
  define('word', [named('variable')], 'String', READ, 'A variable of the game as words.'),
  define(
    'version',
    [],
    'String',
    READ,
    'The version of the game, as `1.4.0`. A time or a score kept under another version was made in another game.',
  ),
  define(
    'setWord',
    [named('variable'), named('value')],
    'void',
    WRITE,
    'Put words in a variable of the game.',
  ),
  define(
    'send',
    [named('message')],
    'void',
    WRITE,
    'Send a message that rules and scripts can wait for.',
  ),
  define('heard', [named('message')], 'bool', READ, 'Whether a message was sent in the last step.'),
  define(
    'pressed',
    [named('action')],
    'bool',
    ['input.read'],
    'Whether an input went down in this step.',
  ),
  define('held', [named('action')], 'bool', ['input.read'], 'Whether an input is down.'),
  define(
    'stickX',
    [named('action')],
    'f32',
    ['input.read'],
    'How far a stick is to the right, from -1 to 1.',
  ),
  define(
    'stickY',
    [named('action')],
    'f32',
    ['input.read'],
    'How far a stick is up, from -1 to 1.',
  ),
  define(
    'chance',
    [],
    'f32',
    WRITE,
    'The next number from 0 to 1. A game played again from the same seed rolls the same ones.',
  ),
  define('seconds', [], 'f32', READ, 'How long this scene has been played.'),
  define(
    'sound',
    [named('name'), size('volume')],
    'void',
    ['audio.write'],
    'Play a sound: a file under `assets/`, or a built-in one such as `coin`, `hit` or `win`.',
  ),
  define(
    'burst',
    [named('kind'), ...PLACE],
    'void',
    WRITE,
    'A burst of particles at a place: `sparks`, `smoke`, `confetti`, `stars`.',
  ),
  define(
    'say',
    [named('words'), size('seconds')],
    'void',
    WRITE,
    'Show words at the bottom of the screen. Zero seconds waits for a press.',
  ),
  define(
    'showScreen',
    [named('name')],
    'void',
    WRITE,
    'Show one of the game’s screens, or something of this scene’s, by its id.',
  ),
  define('hideScreen', [named('name')], 'void', WRITE, 'Hide one of them.'),
  define('screenShown', [named('name')], 'bool', READ, 'Whether one of them is shown.'),
  define('shake', [size('strength'), size('seconds')], 'void', WRITE, 'Shake the camera.'),
  define(
    'replay',
    [size('seconds'), size('speed')],
    'void',
    WRITE,
    'Show the last seconds again, from what was drawn. At a speed of 0.5 it takes twice as long, and under nought it goes backwards first and comes back. The game waits for it and nothing in it changes.',
  ),
  define('play', [named('timeline')], 'void', WRITE, 'Play a timeline from its start.'),
  define('win', [named('words')], 'void', WRITE, 'End the game, won, with words on the screen.'),
  define('lose', [named('words')], 'void', WRITE, 'End the game, lost, with words on the screen.'),
  define(
    'goTo',
    [named('scene')],
    'void',
    WRITE,
    'Go to another scene. An empty name starts this one again.',
  ),
  define('came', [{ name: 'which', type: 'i32' }], 'void', WRITE, `${WATCHED}A step was come to.`),
  define(
    'seen',
    [{ name: 'which', type: 'i32' }, size('value')],
    'f32',
    READ,
    `${WATCHED}What a number was, handed on as it is.`,
  ),
  define(
    'seenText',
    [{ name: 'which', type: 'i32' }, named('value')],
    'String',
    READ,
    `${WATCHED}What a text was, handed on as it is.`,
  ),
  define(
    'seenFlag',
    [
      { name: 'which', type: 'i32' },
      { name: 'value', type: 'bool' },
    ],
    'bool',
    READ,
    `${WATCHED}Whether something was so, handed on as it is.`,
  ),
];

const option = (value: Entity | null): Option<Entity> =>
  value === null ? { tag: 'none' } : { tag: 'some', value };

/** Those functions over a game that is running. */
export function gameImplementation(game: GameServices): Record<string, unknown> {
  return {
    find: (id: string) => option(game.find(id)),
    first: (tag: string) => option(game.first(tag)),
    count: (tag: string) => game.count(tag),
    has: (one: Entity, tag: string) => game.has(one, tag),
    addTag: (one: Entity, tag: string) => game.tag(one, tag, true),
    dropTag: (one: Entity, tag: string) => game.tag(one, tag, false),
    make: (prefab: string, x: number, y: number, z: number) => option(game.make(prefab, x, y, z)),
    remove: (one: Entity) => game.remove(one),
    show: (one: Entity) => game.show(one, true),
    hide: (one: Entity) => game.show(one, false),
    moveTo: (one: Entity, x: number, y: number, z: number) => game.moveTo(one, x, y, z),
    push: (one: Entity, x: number, y: number, z: number) => game.push(one, x, y, z),
    hurt: (one: Entity, amount: number) => game.hurt(one, amount),
    touching: (one: Entity, tag: string) => game.touching(one, tag),
    setting: (one: Entity, property: string) => game.setting(one, property),
    change: (one: Entity, property: string, value: number) => game.change(one, property, value),
    number: (variable: string) => game.number(variable),
    setNumber: (variable: string, value: number) => game.setNumber(variable, value),
    word: (variable: string) => game.word(variable),
    setWord: (variable: string, value: string) => game.setWord(variable, value),
    send: (message: string) => game.send(message),
    heard: (message: string) => game.heard(message),
    pressed: (action: string) => game.pressed(action),
    held: (action: string) => game.held(action),
    stickX: (action: string) => game.stick(action, 'x'),
    stickY: (action: string) => game.stick(action, 'y'),
    chance: () => game.chance(),
    seconds: () => game.seconds(),
    sound: (name: string, volume: number) => game.sound(name, volume),
    burst: (kind: string, x: number, y: number, z: number) => game.burst(kind, x, y, z),
    say: (words: string, seconds: number) => game.say(words, seconds),
    showScreen: (name: string) => game.screen(name, true),
    hideScreen: (name: string) => game.screen(name, false),
    screenShown: (name: string) => game.screenShown(name),
    shake: (strength: number, seconds: number) => game.shake(strength, seconds),
    replay: (seconds: number, speed: number) => game.replay(seconds, speed),
    play: (timeline: string) => game.play(timeline),
    win: (words: string) => game.end(true, words),
    lose: (words: string) => game.end(false, words),
    goTo: (scene: string) => game.goTo(scene),
    version: () => game.version(),
    came: (which: number) => game.watched(which),
    seen: (which: number, value: number) => (game.watched(which, value), value),
    seenText: (which: number, value: string) => (game.watched(which, value), value),
    seenFlag: (which: number, value: boolean) => (game.watched(which, value), value),
  };
}
