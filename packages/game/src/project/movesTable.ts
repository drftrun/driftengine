/**
 * What a move in a fight is made of.
 *
 * **Time is in sixtieths of a second**, one for each step of the run, because that is how a fight is thought about: a
 * jab that comes out in ten beats a kick that comes out in fifteen. What a move does is decided by its row and the two
 * bodies and not by where a fist is drawn, so the same numbers fight the same whoever is drawn over them. What that
 * gives up is that a fist that is seen to miss by a hand's breadth may hit; the editor draws the reach for that reason.
 */
import { choice, integer, motion, noise, number, text, toggle } from './fields.ts';
import { EFFECTS } from './soundNames.ts';
import type { Kind } from './fields.ts';

const FRAMES = { min: 0, max: 600, unit: '1/60 s' } as const;

/** One move. `next` beside its fields says what it can go on into. */
export const MOVE: Kind = {
  type: 'move',
  label: 'Move',
  help: 'Something a fighter does when its buttons are pressed.',
  fields: [
    text(
      'input',
      'Buttons',
      'left punch',
      'What is pressed: left punch, right punch, left kick, right kick, together with + and after one another with a comma. Ways are said towards the opponent: forward, back, up, down, down-forward. “down, down-forward, forward + right punch”. Empty is only reached from another move.',
    ),
    choice(
      'from',
      'From',
      {
        standing: 'Standing',
        crouching: 'Crouching',
        running: 'Running in',
        jumping: 'In the air',
      },
      'standing',
      'How whoever does it has to be.',
    ),
    motion(
      'motion',
      'Motion',
      'jab',
      'What they are seen to do: one of the motions every person has, or a clip of their own model.',
    ),
    toggle('mirrored', 'Left for right', false, 'The same motion from the other side.'),
    integer('startup', 'Starts in', 12, 'Until it can hit.', { ...FRAMES, min: 1 }),
    integer('active', 'Hits for', 3, 'While it can.', { ...FRAMES, min: 1 }),
    integer('recovery', 'Ends in', 20, 'After that, until they can do something else.', FRAMES),
    choice(
      'height',
      'Height',
      {
        high: 'High: over somebody who crouches',
        mid: 'Middle: through a crouching guard',
        low: 'Low: under a standing guard',
        throw: 'Takes hold: guard does not stop it',
        none: 'Hits nobody',
      },
      'high',
      'Which guard stops it.',
    ),
    number('reach', 'Reach', 1, 'From one body to the other.', {
      min: 0,
      max: 20,
      step: 0.05,
      unit: 'm',
    }),
    number('damage', 'Damage', 10, 'Out of the health of whoever is hit.', { min: 0, max: 10000 }),
    integer(
      'onHit',
      'Ahead after a hit',
      4,
      'How much sooner than the other they can act, or later where it is minus.',
      { min: -300, max: 300, unit: '1/60 s' },
    ),
    integer(
      'onGuard',
      'Ahead after a guard',
      -6,
      'The same where it was guarded. Far below 0 can be punished.',
      { min: -300, max: 300, unit: '1/60 s' },
    ),
    choice(
      'does',
      'A hit',
      {
        stun: 'Stops them',
        stagger: 'Leaves them reeling',
        launch: 'Throws them up, to be hit again',
        down: 'Knocks them down',
      },
      'stun',
      'What becomes of whoever is hit.',
    ),
    number('push', 'Pushes', 0.35, 'How far back they go.', {
      min: -5,
      max: 20,
      step: 0.05,
      unit: 'm',
    }),
    number('step', 'Steps', 0.15, 'How far forward it carries whoever does it.', {
      min: -5,
      max: 20,
      step: 0.05,
      unit: 'm',
    }),
    number('rise', 'Leaps', 0, 'How high it carries them.', {
      min: 0,
      max: 10,
      step: 0.1,
      unit: 'm',
    }),
    noise('sound', 'Where it lands', '', 'Empty is the sound of whoever does it.'),
    choice(
      'effect',
      'Where it lands',
      { '': 'As whoever does it', ...EFFECTS },
      '',
      'What is seen there.',
      { fold: 'Effects' },
    ),
  ],
};

/** How one move goes on into another. */
export const NEXT: Kind = {
  type: 'next',
  label: 'Goes on',
  help: 'Another move this one can become, without ending first.',
  fields: [
    text('move', 'Into', '', 'The id of the move.'),
    text(
      'input',
      'Buttons',
      '',
      'What is pressed for it here. Empty is what the move itself asks for.',
    ),
    integer(
      'after',
      'From',
      0,
      'Counted from the start of this move. 0 is as soon as it has hit or missed.',
      FRAMES,
    ),
    choice(
      'when',
      'Where this one',
      { always: 'Did anything', hit: 'Hit', guard: 'Was guarded', touch: 'Hit or was guarded' },
      'always',
      'What has to have happened.',
    ),
  ],
};

export const BUTTONS = ['left punch', 'right punch', 'left kick', 'right kick'] as const;
export type FightButton = (typeof BUTTONS)[number];
