/** Everything that can be drawn over the picture, described once. */
import {
  asset,
  choice,
  color,
  integer,
  longtext,
  number,
  text,
  toggle,
  variable,
  action,
  when,
} from './fields.ts';
import type { Field, Kind } from './fields.ts';

/** The kinds of letters there are without a file, and one that is a font of the game's own. */
export const FACES = {
  plain: 'Plain',
  round: 'Round',
  narrow: 'Narrow',
  typed: 'Typewriter',
  book: 'Book',
  own: 'A font of its own',
};

/** The kind of letters, and the font file where it is the game's own. `name` is the field of the face. */
export const letters = (
  name = 'face',
  font = 'font',
  extra: { readonly fold?: string } = {},
): Field[] => [
  choice(name, 'Letters', FACES, 'plain', 'The kind of letters.', extra),
  asset(font, 'Font', null, 'A font file of the game: TTF, OTF, WOFF or WOFF2.', {
    asset: 'font',
    ...extra,
    ...when(name, 'own'),
  }),
];

const PLACES = {
  'top-left': 'Top left',
  top: 'Top',
  'top-right': 'Top right',
  left: 'Left',
  middle: 'Middle',
  right: 'Right',
  'bottom-left': 'Bottom left',
  bottom: 'Bottom',
  'bottom-right': 'Bottom right',
};

const placed = (where: string): Field[] => [
  choice('at', 'Place', PLACES, where, 'The part of the screen it is held to.'),
  integer('x', 'Across', 24, 'From that edge.', { min: -4000, max: 4000, unit: 'px' }),
  integer('y', 'Down', 24, 'From that edge.', { min: -4000, max: 4000, unit: 'px' }),
  toggle('shown', 'Shown', true, 'Off waits for a rule to show it.'),
];

/** Every kind of thing that can be on the screen, over the game. */
export const HUD: readonly Kind[] = [
  {
    type: 'text',
    label: 'Words',
    help: 'A line or a paragraph. {score} is replaced by a variable.',
    fields: [
      longtext('text', 'Words', 'Score {score}', 'What it says.'),
      number('size', 'Size', 24, 'In points.', { min: 6, max: 300, unit: 'pt' }),
      color('color', 'Colour', '#ffffff', 'Of the words.'),
      ...letters(),
      toggle('bold', 'Bold', true, 'Thicker letters.'),
      toggle('panel', 'On a panel', false, 'A dark plate behind it.'),
      ...placed('top-left'),
    ],
  },
  {
    type: 'bar',
    label: 'Bar',
    help: 'A bar as long as a variable, such as health.',
    fields: [
      variable('value', 'Shows', 'health', 'The variable it follows.'),
      number('most', 'Full at', 3, 'The value that fills it.', { min: 0.0001 }),
      integer('width', 'Width', 220, 'Of the whole bar.', { min: 10, max: 2000, unit: 'px' }),
      integer('height', 'Height', 16, 'Of the bar.', { min: 2, max: 200, unit: 'px' }),
      color('color', 'Colour', '#e5484d', 'Of the full part.'),
      text('label', 'Label', '', 'Words beside it.'),
      toggle(
        'flip',
        'From the right',
        false,
        'It empties towards the right, as the one of whoever stands there.',
      ),
      toggle('trail', 'Leaves a trail', false, 'What was just lost stays white for a moment.'),
      ...placed('top-left'),
    ],
  },
  {
    type: 'counter',
    label: 'Counter',
    help: 'A picture or a sign, and a number beside it.',
    fields: [
      variable('value', 'Shows', 'score', 'The variable it follows.'),
      asset('icon', 'Picture', null, 'Drawn beside the number.', { asset: 'image' }),
      text('sign', 'Sign', '★', 'Drawn where there is no picture.'),
      number('size', 'Size', 28, 'In points.', { min: 6, max: 300, unit: 'pt' }),
      color('color', 'Colour', '#ffffff', 'Of the number.'),
      ...letters(),
      ...placed('top-right'),
    ],
  },
  {
    type: 'button',
    label: 'Button',
    help: 'Something to press, with a mouse or a finger.',
    fields: [
      text('text', 'Words', 'Play', 'What it says.'),
      text('message', 'Says', 'play', 'The message a rule can wait for.'),
      action('action', 'Presses', '', 'Or an input it stands for, such as jump.'),
      number('size', 'Size', 20, 'In points.', { min: 6, max: 200, unit: 'pt' }),
      color('color', 'Colour', '#f5a524', 'Of the button.'),
      ...letters(),
      ...placed('bottom'),
    ],
  },
  {
    type: 'picture',
    label: 'Picture',
    help: 'A picture held to the screen.',
    fields: [
      asset('file', 'Picture', null, 'What to show.', { asset: 'image' }),
      integer('width', 'Width', 160, 'On the screen. The height follows.', {
        min: 1,
        max: 4000,
        unit: 'px',
      }),
      number('opacity', 'Opacity', 1, 'Below 1 it can be seen through.', {
        min: 0,
        max: 1,
        step: 0.05,
      }),
      ...placed('middle'),
    ],
  },
  {
    type: 'players',
    label: 'Players',
    help: 'Who plays, with a variable beside each, for a game played online.',
    fields: [
      variable('value', 'Shows', 'score', 'The variable beside each name.'),
      toggle('least', 'Least first', false, 'For a game won by the fewest, as in golf.'),
      text('title', 'Title', '', 'Words over the list.'),
      number('size', 'Size', 16, 'In points.', { min: 6, max: 200, unit: 'pt' }),
      color('color', 'Colour', '#ffffff', 'Of the letters.'),
      ...letters(),
      toggle('panel', 'On a panel', true, 'A dark plate behind it.'),
      ...placed('top-right'),
    ],
  },
  {
    type: 'cross',
    label: 'Crosshair',
    help: 'A mark in the middle, for aiming.',
    fields: [
      choice(
        'kind',
        'Kind',
        { dot: 'Dot', cross: 'Cross', ring: 'Ring' },
        'dot',
        'What it looks like.',
      ),
      integer('size', 'Size', 8, 'Across.', { min: 2, max: 200, unit: 'px' }),
      color('color', 'Colour', '#ffffff', 'Of the mark.'),
      toggle('shown', 'Shown', true, 'Off waits for a rule to show it.'),
    ],
  },
];

const byType = new Map(HUD.map((one) => [one.type, one]));

/** A kind of thing on the screen, by its type. */
export function hudKind(type: string): Kind | undefined {
  return byType.get(type);
}
