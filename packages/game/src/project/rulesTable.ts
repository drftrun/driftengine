/**
 * What a rule can wait for, check and do, described once.
 *
 * **`say` is the sentence**, with each field where its name stands in braces, so the editor shows a rule as
 * words and an agent reads the same words back. A field that names an entity takes its id, `self` for the one
 * the rule is on, `other` for the one that touched it, or `#tag` where `many` says so.
 */
import { LOOKS } from './looks.ts';
import {
  action,
  any,
  asset,
  choice,
  color,
  entity,
  hudItem,
  longtext,
  music,
  noise,
  number,
  prefab,
  property,
  scene,
  tag,
  text,
  timeline,
  toggle,
  variable,
  vector,
  when,
} from './fields.ts';
import { SOUNDS } from './soundNames.ts';
import type { Kind } from './fields.ts';

/** A part of a rule: what it is called, how it is said, and its fields. */
export interface StepKind extends Kind {
  readonly say: string;
  readonly group: string;
}

const COMPARE = {
  '=': 'is',
  '!=': 'is not',
  '>': 'is more than',
  '<': 'is less than',
  '>=': 'is at least',
  '<=': 'is at most',
};
const WHO = { many: true } as const;

const LOOK_NAMES = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, look.name]));

/** Everything a rule can wait for. */
export const WHENS: readonly StepKind[] = [
  {
    type: 'start',
    label: 'The scene starts',
    group: 'Scene',
    say: 'the scene starts',
    help: 'Once, before the first step.',
    fields: [],
  },
  {
    type: 'touch',
    label: 'Something touches it',
    group: 'Touch',
    say: '{by} touches {who}',
    help: 'The moment two things meet.',
    fields: [
      entity('who', 'What', 'self', 'The thing touched.', WHO),
      tag('by', 'By', 'player', 'The tag of what touches it. Empty is anything.'),
    ],
  },
  {
    type: 'leave',
    label: 'Something leaves it',
    group: 'Touch',
    say: '{by} leaves {who}',
    help: 'The moment they part.',
    fields: [
      entity('who', 'What', 'self', 'The thing left.', WHO),
      tag('by', 'By', 'player', 'The tag of what leaves it. Empty is anything.'),
    ],
  },
  {
    type: 'press',
    label: 'A button is pressed',
    group: 'Input',
    say: 'the player presses {action}',
    help: 'A key, a pad button or a button on the screen.',
    fields: [action('action', 'Button', 'use', 'The input to wait for.')],
  },
  {
    type: 'near',
    label: 'A button is pressed near it',
    group: 'Input',
    say: '{by} presses {action} near {who}',
    help: 'For doors, people and switches.',
    fields: [
      entity('who', 'What', 'self', 'The thing to be near.'),
      action('action', 'Button', 'use', 'The input to wait for.'),
      tag('by', 'By', 'player', 'The tag of who has to be near.'),
      number('reach', 'Within', 2.5, 'How near is near enough.', { min: 0, max: 1000, unit: 'm' }),
      text('hint', 'Hint', 'Press {use}', 'Shown while near. Empty shows none.'),
    ],
  },
  {
    type: 'click',
    label: 'It is clicked or tapped',
    group: 'Input',
    say: '{who} is clicked',
    help: 'With the mouse, or a finger.',
    fields: [entity('who', 'What', 'self', 'The thing clicked.', WHO)],
  },
  {
    type: 'every',
    label: 'Every few seconds',
    group: 'Time',
    say: 'every {seconds} seconds',
    help: 'Again and again.',
    fields: [
      number('seconds', 'Seconds', 1, 'From one to the next.', {
        min: 0.02,
        max: 100000,
        step: 0.1,
      }),
    ],
  },
  {
    type: 'after',
    label: 'After a while',
    group: 'Time',
    say: 'after {seconds} seconds',
    help: 'Once, counted from the start of the scene.',
    fields: [
      number('seconds', 'Seconds', 3, 'How long after the start.', {
        min: 0,
        max: 100000,
        step: 0.1,
      }),
    ],
  },
  {
    type: 'variable',
    label: 'A variable reaches a value',
    group: 'Variables',
    say: '{variable} {is} {value}',
    help: 'The moment it becomes true.',
    fields: [
      variable('variable', 'Variable', 'score', 'Which one.'),
      choice('is', 'Is', COMPARE, '>=', 'How to compare.'),
      any('value', 'Value', 10, 'To compare with.'),
    ],
  },
  {
    type: 'none',
    label: 'None are left',
    group: 'Scene',
    say: 'no {tag} is left',
    help: 'The moment the last thing with a tag is gone.',
    fields: [tag('tag', 'Tag', 'enemy', 'The tag to count.')],
  },
  {
    type: 'hurt',
    label: 'It is hurt',
    group: 'Scene',
    say: '{who} is hurt',
    help: 'Each time its health falls.',
    fields: [entity('who', 'Who', 'self', 'The thing with health.', WHO)],
  },
  {
    type: 'beaten',
    label: 'Its health runs out',
    group: 'Scene',
    say: '{who} has no health left',
    help: 'Whatever it does then, go or come back. The other is who did it.',
    fields: [entity('who', 'Who', 'self', 'The thing with health.', WHO)],
  },
  {
    type: 'join',
    label: 'Somebody joins',
    group: 'Online',
    say: 'somebody joins',
    help: 'In a game played by several. The other is their player.',
    fields: [],
  },
  {
    type: 'quit',
    label: 'Somebody leaves',
    group: 'Online',
    say: 'somebody leaves',
    help: 'In a game played by several. The other is who was their player.',
    fields: [],
  },
  {
    type: 'fight',
    label: 'Something in a fight',
    group: 'Scene',
    say: '{who} {what}',
    help: 'A blow, a guard, a fall, a round: heard from a fighter.',
    fields: [
      entity('who', 'Who', 'self', 'The fighter.', WHO),
      choice(
        'what',
        'What',
        {
          hits: 'hits the other',
          hit: 'is hit',
          guards: 'guards',
          counter: 'catches the other in the middle of a move',
          launches: 'throws the other up',
          throws: 'takes hold of the other',
          escapes: 'gets out of a hold',
          falls: 'has no health left',
          round: 'wins a round',
          match: 'wins the match',
        },
        'hits',
        'What happens.',
      ),
    ],
  },
  {
    type: 'race',
    label: 'Something in a race',
    group: 'Scene',
    say: '{who} {what}',
    help: 'Heard from whoever is in it.',
    fields: [
      entity('who', 'Who', 'self', 'The car.', WHO),
      choice(
        'what',
        'What',
        {
          lap: 'begins another lap',
          wins: 'is first over the line',
          finishes: 'is over the line after somebody',
        },
        'lap',
        'What happens.',
      ),
    ],
  },
  {
    type: 'gone',
    label: 'It is gone',
    group: 'Scene',
    say: '{who} is gone',
    help: 'When it is destroyed, taken or runs out of health.',
    fields: [entity('who', 'Who', 'self', 'Which thing.', WHO)],
  },
  {
    type: 'message',
    label: 'A message is sent',
    group: 'Scene',
    say: 'the message {message} is sent',
    help: 'From a rule, a button on the screen, a timeline or a script.',
    fields: [text('message', 'Message', 'open', 'The word to wait for.')],
  },
  {
    type: 'ended',
    label: 'A timeline ends',
    group: 'Scene',
    say: 'the timeline {timeline} ends',
    help: 'When it reaches its last moment.',
    fields: [timeline('timeline', 'Timeline', null, 'Which one.')],
  },
];

/** Everything a rule can ask before it does anything. */
export const IFS: readonly StepKind[] = [
  {
    type: 'variable',
    label: 'A variable',
    group: 'Variables',
    say: '{variable} {is} {value}',
    help: 'Compares a variable with a value.',
    fields: [
      variable('variable', 'Variable', 'score', 'Which one.'),
      choice('is', 'Is', COMPARE, '>=', 'How to compare.'),
      any('value', 'Value', 1, 'To compare with.'),
    ],
  },
  {
    type: 'count',
    label: 'How many there are',
    group: 'Scene',
    say: 'the number of {tag} {is} {value}',
    help: 'Counts the things with a tag.',
    fields: [
      tag('tag', 'Tag', 'enemy', 'The tag to count.'),
      choice('is', 'Is', COMPARE, '=', 'How to compare.'),
      number('value', 'Value', 0, 'To compare with.'),
    ],
  },
  {
    type: 'distance',
    label: 'How far apart',
    group: 'Scene',
    say: '{a} is within {metres} metres of {b}',
    help: 'Measures between two things.',
    fields: [
      entity('a', 'From', 'self', 'One thing.'),
      entity('b', 'To', '#player', 'The other.', WHO),
      number('metres', 'Within', 5, 'How far.', { min: 0, max: 100000, unit: 'm' }),
    ],
  },
  {
    type: 'held',
    label: 'A button is held',
    group: 'Input',
    say: '{action} is held',
    help: 'True while it is down.',
    fields: [action('action', 'Button', 'use', 'Which one.')],
  },
  {
    type: 'shown',
    label: 'It is there',
    group: 'Scene',
    say: '{who} is there',
    help: 'Not gone and not hidden.',
    fields: [entity('who', 'Who', 'self', 'Which thing.', WHO)],
  },
  {
    type: 'chance',
    label: 'By chance',
    group: 'Scene',
    say: 'by chance, {percent} times in 100',
    help: 'The same for everybody who plays the same way.',
    fields: [number('percent', 'In 100', 50, 'How often.', { min: 0, max: 100 })],
  },
  {
    type: 'hour',
    label: 'The time of day',
    group: 'Scene',
    say: 'the hour is between {from} and {to}',
    help: 'With a real sky. From 20 to 6 is the night.',
    fields: [
      number('from', 'From', 20, 'The first hour.', { min: 0, max: 24 }),
      number('to', 'To', 6, 'The last hour.', { min: 0, max: 24 }),
    ],
  },
];

/** Everything a rule can do. */
export const DOS: readonly StepKind[] = [
  {
    type: 'set',
    label: 'Set a variable',
    group: 'Variables',
    say: 'set {variable} to {value}',
    help: 'Puts a value in a variable.',
    fields: [
      variable('variable', 'Variable', 'score', 'Which one.'),
      any('value', 'Value', 0, 'A number, a word, or on and off.'),
    ],
  },
  {
    type: 'add',
    label: 'Add to a variable',
    group: 'Variables',
    say: 'add {amount} to {variable}',
    help: 'Below 0 takes away.',
    fields: [
      variable('variable', 'Variable', 'score', 'Which one.'),
      number('amount', 'Amount', 1, 'How much.'),
    ],
  },
  {
    type: 'destroy',
    label: 'Remove it',
    group: 'Things',
    say: 'remove {who}',
    help: 'It is gone for good, and everything that hangs from it.',
    fields: [entity('who', 'What', 'self', 'What to remove.', WHO)],
  },
  {
    type: 'make',
    label: 'Make a copy',
    group: 'Things',
    say: 'make {prefab} at {at}',
    help: 'Makes a prefab somewhere.',
    fields: [
      prefab('prefab', 'What', null, 'Which prefab.'),
      entity('at', 'At', 'self', 'Where it appears.', WHO),
      vector('offset', 'Moved by', [0, 0, 0], 'From there.', { unit: 'm' }),
    ],
  },
  {
    type: 'move',
    label: 'Put it somewhere',
    group: 'Things',
    say: 'put {who} at {to}',
    help: 'At once, with no travelling.',
    fields: [
      entity('who', 'What', 'other', 'What to move.', WHO),
      entity('to', 'At', null, 'Where. Empty uses the place below.'),
      vector('place', 'Place', [0, 0, 0], 'Or so far from there.', { unit: 'm' }),
    ],
  },
  {
    type: 'home',
    label: 'Make this where it comes back to',
    group: 'Things',
    say: 'make {at} where {who} comes back to',
    help: 'A checkpoint: after a fall, or when its health runs out, it starts from here.',
    fields: [
      entity('who', 'Who', 'other', 'Who comes back.', WHO),
      entity('at', 'At', 'self', 'Where it comes back to.'),
    ],
  },
  {
    type: 'glide',
    label: 'Move it smoothly',
    group: 'Things',
    say: 'move {who} by {by} in {seconds} seconds',
    help: 'For doors and lifts.',
    fields: [
      entity('who', 'What', 'self', 'What to move.', WHO),
      vector('by', 'By', [0, 3, 0], 'How far, each way.', { unit: 'm' }),
      number('seconds', 'In', 1, 'How long it takes.', { min: 0, max: 600, step: 0.1, unit: 's' }),
    ],
  },
  {
    type: 'push',
    label: 'Push it',
    group: 'Things',
    say: 'push {who} by {speed}',
    help: 'Loose things and characters.',
    fields: [
      entity('who', 'What', 'other', 'What to push.', WHO),
      vector('speed', 'Speed', [0, 10, 0], 'Added to the way it goes.', { unit: 'm/s' }),
    ],
  },
  {
    type: 'show',
    label: 'Show or hide it',
    group: 'Things',
    say: '{how} {who}',
    help: 'A hidden thing is not solid either.',
    fields: [
      entity('who', 'What', 'self', 'Which thing.', WHO),
      choice(
        'how',
        'How',
        { show: 'show', hide: 'hide', toggle: 'show or hide' },
        'show',
        'What to do.',
      ),
    ],
  },
  {
    type: 'change',
    label: 'Change a setting',
    group: 'Things',
    say: 'change {property} of {who} to {value}',
    help: 'Any setting of any component, such as light.strength or motion.running.',
    fields: [
      entity('who', 'What', 'self', 'Which thing.', WHO),
      property('property', 'Setting', 'light.strength', 'The component and its setting.'),
      any('value', 'To', 0, 'The new value.'),
    ],
  },
  {
    type: 'tag',
    label: 'Change a tag',
    group: 'Things',
    say: '{how} the tag {tag} on {who}',
    help: 'Tags decide who a rule is about.',
    fields: [
      entity('who', 'What', 'self', 'Which thing.', WHO),
      tag('tag', 'Tag', 'player', 'Which tag.'),
      choice('how', 'How', { add: 'put', remove: 'take away' }, 'add', 'What to do.'),
    ],
  },
  {
    type: 'damage',
    label: 'Hurt or heal it',
    group: 'Things',
    say: 'take {amount} health from {who}',
    help: 'Below 0 heals.',
    fields: [
      entity('who', 'Who', 'other', 'The thing with health.', WHO),
      number('amount', 'Amount', 1, 'How much.'),
    ],
  },
  {
    type: 'sound',
    label: 'Play a sound',
    group: 'Sound',
    say: 'play the sound {file}{built}',
    help: 'Once, from where the rule is.',
    fields: [
      asset('file', 'File', null, 'Empty plays the built-in one.', { asset: 'sound' }),
      choice(
        'built',
        'Built in',
        SOUNDS,
        'coin',
        'Made by the engine, with no file.',
        when('file', null),
      ),
      number('volume', 'Volume', 0.7, '0 is silent.', { min: 0, max: 1, step: 0.05 }),
      number('pitch', 'Pitch', 1, '2 is an octave up and twice as fast.', {
        min: 0.1,
        max: 4,
        step: 0.05,
      }),
      toggle(
        'alone',
        'One at a time',
        false,
        'It cuts off the last one that the same thing played so: for somebody’s voice, who has one mouth.',
      ),
    ],
  },
  {
    type: 'music',
    label: 'Change the music',
    group: 'Sound',
    say: 'the music becomes {music}',
    help: 'For the rest of the scene, or until it is changed again.',
    fields: [
      music('music', 'To', 'tense', 'None lets it fade away.'),
      number('volume', 'Volume', 0.5, '0 is silent.', { min: 0, max: 1, step: 0.05 }),
      number('seconds', 'Over', 1.5, 'How long one takes to become the other.', {
        min: 0,
        max: 30,
        step: 0.1,
        unit: 's',
      }),
    ],
  },
  {
    type: 'burst',
    label: 'Burst of particles',
    group: 'Sound',
    say: 'a burst of {kind} at {at}',
    help: 'A puff, sparks or confetti, once.',
    fields: [
      choice(
        'kind',
        'Kind',
        {
          sparks: 'sparks',
          smoke: 'smoke',
          dust: 'dust',
          magic: 'magic',
          confetti: 'confetti',
          splash: 'water',
          stars: 'stars',
          fire: 'fire',
        },
        'sparks',
        'What it is made of.',
      ),
      entity('at', 'At', 'self', 'Where.', WHO),
      number('amount', 'Amount', 1, 'How many, against the usual.', {
        min: 0.1,
        max: 10,
        step: 0.1,
      }),
      color('color', 'Colour', '#ffffff', 'White leaves it as it is.'),
    ],
  },
  {
    type: 'play',
    label: 'Play a timeline',
    group: 'Scene',
    say: '{how} the timeline {timeline}',
    help: 'A cutscene, a door or a lift.',
    fields: [
      timeline('timeline', 'Timeline', null, 'Which one.'),
      choice(
        'how',
        'How',
        { play: 'play', stop: 'stop', back: 'play backwards' },
        'play',
        'What to do.',
      ),
    ],
  },
  {
    type: 'camera',
    label: 'Change the camera',
    group: 'Scene',
    say: 'look through {camera}',
    help: 'Until another one is chosen.',
    fields: [entity('camera', 'Camera', null, 'An entity with a camera.')],
  },
  {
    type: 'shake',
    label: 'Shake the camera',
    group: 'Scene',
    say: 'shake the camera',
    help: 'For a hit or an explosion.',
    fields: [
      number('strength', 'Strength', 0.4, 'How hard.', { min: 0, max: 5, step: 0.05 }),
      number('seconds', 'For', 0.4, 'How long.', { min: 0, max: 20, step: 0.1, unit: 's' }),
    ],
  },
  {
    type: 'rumble',
    label: 'Rumble',
    group: 'Scene',
    say: 'rumble the controller',
    help: 'The pad shakes in the hands of whoever plays, or the phone does: a hit, a landing, an engine.',
    fields: [
      number('strong', 'Deep', 0.8, 'The heavy motor, for a blow or a crash.', {
        min: 0,
        max: 1,
        step: 0.05,
      }),
      number('weak', 'Fine', 0.4, 'The light motor, for a buzz or a hum.', {
        min: 0,
        max: 1,
        step: 0.05,
      }),
      number('seconds', 'For', 0.25, 'How long.', { min: 0, max: 5, step: 0.05, unit: 's' }),
    ],
  },
  {
    type: 'slow',
    label: 'Slow time down',
    group: 'Scene',
    say: 'time goes at {speed} for {seconds} seconds',
    help: 'For a moment worth seeing: a last blow, a near miss.',
    fields: [
      number('speed', 'Speed', 0.3, '1 is as always, 0.3 is a third.', {
        min: 0.1,
        max: 1,
        step: 0.05,
      }),
      number('seconds', 'For', 1, 'As the player counts them.', {
        min: 0.1,
        max: 20,
        step: 0.1,
        unit: 's',
      }),
    ],
  },
  {
    type: 'replay',
    label: 'Show the last seconds again',
    group: 'Scene',
    say: 'show the last {seconds} seconds again {way}, at {speed} of their speed',
    help: 'A goal, a knockout, a near miss: what was on the screen, shown again. The game waits for it and goes on from where it was, and what follows it in the rule is seen after it. Any button skips it. Where several play nobody is made to wait, so it is not shown.',
    fields: [
      number('seconds', 'Seconds', 3, 'How much of it, back from now.', {
        min: 0.5,
        max: 10,
        step: 0.5,
        unit: 's',
      }),
      number('speed', 'Speed', 0.5, '1 is as it went, 0.5 takes twice as long.', {
        min: 0.1,
        max: 4,
        step: 0.05,
      }),
      choice(
        'way',
        'Which way',
        {
          forwards: 'as it happened',
          backwards: 'backwards',
          both: 'backwards and then as it happened',
        },
        'forwards',
        'Backwards begins at what is there now. Only backwards, it ends in the past and cuts back.',
      ),
      entity('camera', 'Seen from', null, 'An entity with a camera. Empty is as it was seen.'),
    ],
  },
  {
    type: 'world',
    label: 'Change the world',
    group: 'Scene',
    say: 'change {property} to {value} in {seconds} seconds',
    help: 'The hour, the haze, the weather, the brightness.',
    fields: [
      property('property', 'Setting', 'world.hour', 'Which one.'),
      any('value', 'To', 20, 'The new value.'),
      number('seconds', 'In', 0, '0 is at once.', { min: 0, max: 3600, step: 0.5, unit: 's' }),
    ],
  },
  {
    type: 'look',
    label: 'Change the look',
    group: 'Scene',
    say: 'the scene turns to {look} in {seconds} seconds',
    help: 'The sky, the light, the air and the picture, all together.',
    fields: [
      choice('look', 'To', LOOK_NAMES, 'night', 'Which look.'),
      number('seconds', 'In', 4, '0 is at once.', { min: 0, max: 3600, step: 0.5, unit: 's' }),
    ],
  },
  {
    type: 'say',
    label: 'Say something',
    group: 'Screen',
    say: 'say “{text}”',
    help: 'Words at the bottom of the screen, as in a story.',
    fields: [
      longtext('text', 'Words', 'Hello!', '{score} is replaced by a variable.'),
      text('who', 'Speaker', '', 'A name above the words.'),
      number('seconds', 'For', 3, '0 waits for a press.', {
        min: 0,
        max: 600,
        step: 0.5,
        unit: 's',
      }),
    ],
  },
  {
    type: 'screen',
    label: 'Show or hide on the screen',
    group: 'Screen',
    say: '{how} {item} on the screen',
    help: 'One of the game’s screens, or words, a bar, a button or a picture of this scene.',
    fields: [
      hudItem('item', 'What', null, 'Which one.'),
      choice(
        'how',
        'How',
        { show: 'show', hide: 'hide', toggle: 'show or hide' },
        'show',
        'What to do.',
      ),
    ],
  },
  {
    type: 'wait',
    label: 'Wait',
    group: 'Time',
    say: 'wait {seconds} seconds',
    help: 'What follows it happens later.',
    fields: [number('seconds', 'Seconds', 1, 'How long.', { min: 0, max: 3600, step: 0.1 })],
  },
  {
    type: 'send',
    label: 'Send a message',
    group: 'Scene',
    say: 'send the message {message}',
    help: 'Every rule and script waiting for it hears it.',
    fields: [text('message', 'Message', 'open', 'The word.')],
  },
  {
    type: 'stages',
    label: 'Let them choose a stage',
    group: 'Game',
    say: 'a stage is chosen',
    help: 'The screen with every scene that can be chosen. Where several play, whoever runs the room chooses.',
    fields: [],
  },
  {
    type: 'scene',
    label: 'Go to a scene',
    group: 'Game',
    say: 'go to the scene {scene}',
    help: 'Variables are kept.',
    fields: [
      scene('scene', 'Scene', null, 'Empty starts this one again.'),
      toggle(
        'reset',
        'Start variables again',
        false,
        'Puts every variable back to what it starts at.',
      ),
    ],
  },
  {
    type: 'win',
    label: 'Win',
    group: 'Game',
    say: 'the game is won: “{text}”',
    help: 'Stops the game and says so.',
    fields: [
      text('text', 'Words', 'You win!', 'What the screen says.'),
      scene('next', 'Then', null, 'The scene that follows. Empty offers to play again.'),
      noise('sound', 'Sound', 'win', 'As it is said.'),
    ],
  },
  {
    type: 'lose',
    label: 'Lose',
    group: 'Game',
    say: 'the game is lost: “{text}”',
    help: 'Stops the game and says so.',
    fields: [
      text('text', 'Words', 'Game over', 'What the screen says.'),
      noise('sound', 'Sound', 'lose', 'As it is said.'),
    ],
  },
  {
    type: 'save',
    label: 'Save',
    group: 'Game',
    say: 'save the game',
    help: 'Keeps the saved variables for the next time: on the device, and on DriftEngine Studio on the account of whoever is signed in.',
    fields: [],
  },
];

const index = (all: readonly StepKind[]): ReadonlyMap<string, StepKind> =>
  new Map(all.map((one) => [one.type, one]));
const whens = index(WHENS);
const ifs = index(IFS);
const dos = index(DOS);

/** A thing a rule can wait for, by its type. */
export const whenKind = (type: string): StepKind | undefined => whens.get(type);
/** A thing a rule can ask, by its type. */
export const ifKind = (type: string): StepKind | undefined => ifs.get(type);
/** A thing a rule can do, by its type. */
export const doKind = (type: string): StepKind | undefined => dos.get(type);
