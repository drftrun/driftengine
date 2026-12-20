/**
 * An interface as data: every part a screen can be made of, how a screen is shown, and the theme all of them wear.
 *
 * **A tree and no coordinates.** Columns and rows hold the rest, and each part is as large as a number, as what is in it
 * (`fit`) or as what is left (`grow`), so one file is right on a desk and on a phone. What it gives up is a thing placed
 * by eye at a pixel, which is right on the one screen it was placed on.
 *
 * **It changes the game the ways a rule does, and no others.** A press runs steps of `rulesTable.ts`, a switch and a slider
 * write one of the game's variables, and words show variables in braces. So nothing here is a second way to program: what
 * a screen can ask for is what a rule can, and it crosses to another computer as one.
 *
 * A field with `theme` is what the theme says where a part says nothing of its own.
 */
import {
  any,
  asset,
  choice,
  color,
  longtext,
  noise,
  number,
  scene,
  size,
  text,
  toggle,
  variable,
  when,
} from './fields.ts';
import { letters } from './hudTable.ts';
import type { Field, Kind } from './fields.ts';
import type { ComponentData, FieldValue, ProjectData, ScreenData, ScreenNode } from './types.ts';

/** A kind of part: whether others can be in it, and whether it can be pressed. */
export interface NodeKind extends Kind {
  readonly holds: boolean;
  readonly pressed: boolean;
}

/** How a screen is shown. */
export const SCREEN: Kind = {
  type: 'screen',
  label: 'Screen',
  help: 'How it is shown.',
  fields: [
    toggle(
      'holds',
      'Holds the game',
      false,
      'The game waits while it is up, and the keys, the pointer and a controller are its own: a menu, a shop. Off, the game goes on under it: the score, the health.',
    ),
    toggle(
      'back',
      'Escape closes it',
      true,
      'Or the button a controller goes back with.',
      when('holds', true),
    ),
    toggle(
      'shown',
      'Up from the start',
      false,
      'When a scene begins. Off waits for a rule or a script to show it.',
    ),
    scene('scene', 'Only in', null, 'Left empty, in every scene.', when('shown', true)),
    choice(
      'scales',
      'Grows with the screen',
      {
        some: 'A little, so that words stay readable',
        all: 'As a picture does',
        none: 'Not at all',
      },
      'some',
      'Its sizes are for a screen of 1280 by 720. Whatever is said here, what would not fit is drawn smaller until it does.',
    ),
    toggle(
      'under',
      'Under a shader over the screen',
      true,
      'Where the game has a shader over the whole picture, it is part of what that shader changes. Off keeps it clean over it.',
    ),
  ],
};

/** How every screen of a game looks, and what one of them may have another way. */
export const THEME: Kind = {
  type: 'theme',
  label: 'Theme',
  help: 'Colours, corners, spacing and letters, for every screen of the game at once.',
  fields: [
    color('ink', 'Words', '#ffffff', 'The colour of what is written.'),
    color(
      'accent',
      'Accent',
      '#f5a524',
      'Main buttons, the full part of a bar, a switch that is on.',
    ),
    color('onAccent', 'Words on the accent', '#14110a', 'What is written on a main button.'),
    color('plate', 'Panels', '#10131a', 'Behind what is on a panel.'),
    number('plateOpacity', 'How solid they are', 0.94, 'Below 1 the game is seen through them.', {
      min: 0,
      max: 1,
      step: 0.01,
    }),
    color(
      'button',
      'Buttons',
      '#2a2f3b',
      'Those that are not the main one, and the empty part of a bar.',
    ),
    color('line', 'Lines', '#3c4250', 'Round panels and buttons.'),
    number('lineWidth', 'Width of the lines', 1, '0 draws none.', {
      min: 0,
      max: 12,
      step: 0.5,
      unit: 'px',
    }),
    number('radius', 'Corners', 12, 'How round. 0 is square.', { min: 0, max: 200, unit: 'px' }),
    number('gap', 'Between things', 10, 'In a column or a row.', { min: 0, max: 400, unit: 'px' }),
    number('padding', 'Inside a panel', 20, 'From its edge to what is in it.', {
      min: 0,
      max: 400,
      unit: 'px',
    }),
    number('text', 'Words', 18, 'How large they are.', { min: 6, max: 200, unit: 'pt' }),
    number('title', 'Titles', 38, 'How large they are.', { min: 6, max: 300, unit: 'pt' }),
    number('small', 'Small words', 14, 'How large they are.', { min: 6, max: 200, unit: 'pt' }),
    ...letters(),
    /*
     * States as a change of whatever colour a thing has, and not as colours of their own: one colour changed and all of
     * them follow, on a part that overrides it as well. What it gives up is a button that turns another hue.
     */
    number(
      'hovered',
      'Under the pointer',
      0.1,
      'How much lighter a button is. Below 0 is darker.',
      {
        min: -1,
        max: 1,
        step: 0.01,
      },
    ),
    number('pressed', 'Held down', -0.16, 'How much lighter a button is. Below 0 is darker.', {
      min: -1,
      max: 1,
      step: 0.01,
    }),
    color(
      'focus',
      'Round what the keys are on',
      '#ffffff',
      'The line that says where a press will go.',
    ),
    number(
      'focusWidth',
      'Its width',
      3,
      '0 draws none, and then nobody with a controller knows where they are.',
      {
        min: 0,
        max: 12,
        step: 0.5,
        unit: 'px',
      },
    ),
    number('disabled', 'What cannot be pressed', 0.4, 'How much of it is seen.', {
      min: 0,
      max: 1,
      step: 0.01,
    }),
  ],
};

/** Whether the engine draws anything over a game: its screens, or its HUD where its settings say so. */
export const drawsInterface = (project: ProjectData): boolean =>
  Object.keys(project.screens).length > 0 || project.game.settings['hud'] === 'engine';

const large = (wide: FieldValue = 'fit', tall: FieldValue = 'fit'): Field[] => [
  size('width', 'Width', wide, 'A number of pixels, as wide as what is in it, or all there is.'),
  size('height', 'Height', tall, 'A number of pixels, as high as what is in it, or all there is.'),
];
const gap = (): Field =>
  number('gap', 'Between them', null, 'From one to the next.', {
    min: 0,
    max: 2000,
    unit: 'px',
    theme: 'gap',
  });
const padding = (value: number | null, from?: string): Field =>
  number('padding', 'Inside', value, 'From its edge to what is in it.', {
    min: 0,
    max: 2000,
    unit: 'px',
    ...(from === undefined ? {} : { theme: from }),
  });
const ENDS = { start: 'At the start', center: 'In the middle', end: 'At the end' };
const across = (value: string): Field =>
  choice(
    'align',
    'Across',
    { ...ENDS, stretch: 'As wide as it' },
    value,
    'Where what is in it stands across the way they go: in a column, left and right.',
  );
const along = (value = 'start'): Field =>
  choice(
    'justify',
    'Along',
    { ...ENDS, between: 'Spread out' },
    value,
    'Where what is in it stands along the way they go: in a column, up and down.',
  );
const way = (value: 'down' | 'across'): Field =>
  choice(
    'way',
    'They go',
    { down: 'Down', across: 'Across' },
    value,
    'Which way what is in it goes.',
  );
const otherwise = (value: 'grey' | 'hide'): Field =>
  choice(
    'otherwise',
    'When it cannot be',
    { grey: 'Pale, and not pressed', hide: 'Not shown' },
    value,
    'Where something it asks for does not hold.',
  );
const heard = (value: string): Field =>
  noise('sound', 'Sound', value, 'As it is pressed, by whoever presses it.', { fold: undefined });
const shade = (from: string, what: string): Field =>
  color('color', 'Colour', null, what, { theme: from });

/** Every part a screen can be made of. */
export const NODES: readonly NodeKind[] = [
  {
    type: 'column',
    label: 'Column',
    holds: true,
    pressed: false,
    help: 'What is in it goes down, one under another.',
    fields: [...large(), gap(), padding(0), across('start'), along()],
  },
  {
    type: 'row',
    label: 'Row',
    holds: true,
    pressed: false,
    help: 'What is in it goes across, one beside another.',
    fields: [...large(), gap(), padding(0), across('center'), along()],
  },
  {
    type: 'panel',
    label: 'Panel',
    holds: true,
    pressed: false,
    help: 'A plate with things on it. One that grows both ways with a low opacity is the shade behind a menu.',
    fields: [
      way('down'),
      ...large(),
      gap(),
      padding(null, 'padding'),
      across('stretch'),
      along(),
      shade('plate', 'Of the plate.'),
      number('opacity', 'How solid', null, 'Below 1 what is behind it is seen.', {
        min: 0,
        max: 1,
        step: 0.01,
        theme: 'plateOpacity',
      }),
      number('radius', 'Corners', null, 'How round.', {
        min: 0,
        max: 400,
        unit: 'px',
        theme: 'radius',
      }),
      color('line', 'Line', null, 'Round it.', { theme: 'line' }),
      number('lineWidth', 'Its width', null, '0 draws none.', {
        min: 0,
        max: 40,
        step: 0.5,
        unit: 'px',
        theme: 'lineWidth',
      }),
      toggle('lifted', 'Lifted', true, 'A soft shadow under it.'),
      asset('picture', 'Picture', null, 'Fills it, behind what is on it.', { asset: 'image' }),
    ],
  },
  {
    type: 'text',
    label: 'Words',
    holds: false,
    pressed: false,
    help: 'A line or a paragraph. {score} is a variable, {jump} the key of an input, and on a thing in the world {health.left} is what that thing has.',
    fields: [
      longtext('text', 'Words', 'Words', 'What it says.'),
      choice(
        'style',
        'Style',
        { text: 'Words', title: 'A title', small: 'Small words' },
        'text',
        'Its size and its weight, from the theme.',
      ),
      number('size', 'Size', null, 'Left out, as large as its style is.', {
        min: 6,
        max: 400,
        unit: 'pt',
      }),
      toggle('bold', 'Bold', false, 'Thicker letters. A title is already.'),
      color('color', 'Colour', null, 'Of the words.', { theme: 'ink' }),
      choice(
        'align',
        'Lines',
        { left: 'To the left', middle: 'In the middle', right: 'To the right' },
        'left',
        'Which side they keep to. What is read from the right starts at the right.',
      ),
      size(
        'width',
        'Width',
        'fit',
        'A number or all there is, and it is broken into lines there. As wide as it is, it stays on one.',
      ),
      choice(
        'edge',
        'Dark edge',
        { auto: 'Where nothing is behind it', soft: 'Always', none: 'Never' },
        'auto',
        'A soft shadow, so that it can be read over the game.',
      ),
    ],
  },
  {
    type: 'picture',
    label: 'Picture',
    holds: false,
    pressed: false,
    help: 'A picture of the game. Say one side, and the other follows.',
    fields: [
      asset('file', 'Picture', null, 'What to show.', { asset: 'image' }),
      ...large(160),
      number('radius', 'Corners', 0, 'How round.', { min: 0, max: 2000, unit: 'px' }),
      number('opacity', 'Opacity', 1, 'Below 1 it can be seen through.', {
        min: 0,
        max: 1,
        step: 0.05,
      }),
      color('color', 'Tint', '#ffffff', 'White leaves it as it is.'),
    ],
  },
  {
    type: 'button',
    label: 'Button',
    holds: true,
    pressed: true,
    help: 'Something to press, and what comes of it. Words of its own, or whatever is in it.',
    fields: [
      text('text', 'Words', 'Press', 'What it says. {score} is replaced by a variable.'),
      choice(
        'look',
        'Look',
        { main: 'The main one', plain: 'One of several', quiet: 'Only words' },
        'plain',
        'One main button on a screen says what to do next.',
      ),
      asset('picture', 'Picture', null, 'Before the words.', { asset: 'image' }),
      color('color', 'Colour', null, 'Of the button. Left out, its look says.'),
      ...large(),
      number(
        'padding',
        'Inside',
        12,
        'From its edge to its words, and twice as much at the sides.',
        {
          min: 0,
          max: 400,
          unit: 'px',
        },
      ),
      way('across'),
      heard('click'),
      otherwise('grey'),
    ],
  },
  {
    type: 'bar',
    label: 'Bar',
    holds: false,
    pressed: false,
    help: 'As full as a variable, such as health. On a thing in the world health.left is what that thing has left, full at health.amount.',
    fields: [
      variable('value', 'Shows', 'health', 'The variable it follows.'),
      any('most', 'Full at', 3, 'The value that fills it, or the variable that holds it.'),
      ...large(220, 14),
      color('color', 'Colour', null, 'Of the full part.', { theme: 'accent' }),
      color('back', 'Behind it', null, 'Of the empty part.', { theme: 'button' }),
      toggle('flip', 'From the right', false, 'It empties towards the right.'),
      toggle('trail', 'Leaves a trail', false, 'What was just lost stays white for a moment.'),
    ],
  },
  {
    type: 'toggle',
    label: 'Switch',
    holds: false,
    pressed: true,
    help: 'Turns a variable on and off: sound, hints, night.',
    fields: [
      text('text', 'Words', 'Sound', 'Before the switch.'),
      variable('variable', 'Turns', '', 'The variable it turns on and off.'),
      ...large(),
      color('color', 'Colour', null, 'While it is on.', { theme: 'accent' }),
      heard('click'),
      otherwise('grey'),
    ],
  },
  {
    type: 'slider',
    label: 'Slider',
    holds: false,
    pressed: true,
    help: 'Sets a variable between two numbers.',
    fields: [
      variable('variable', 'Sets', '', 'The variable it sets.'),
      number('from', 'From', 0, 'Its value at the left.'),
      number('to', 'To', 1, 'Its value at the right.'),
      number(
        'step',
        'In steps of',
        0.05,
        'What an arrow moves it by. 0 lets a pointer stop anywhere.',
        {
          min: 0,
        },
      ),
      ...large(220, 24),
      color('color', 'Colour', null, 'Of the part that is set.', { theme: 'accent' }),
      heard('none'),
      otherwise('grey'),
    ],
  },
  {
    type: 'list',
    label: 'List',
    holds: true,
    pressed: false,
    help: 'Keeps its size, and what does not fit in it is scrolled to: with a wheel, a finger, or by going through it with the keys.',
    fields: [way('down'), ...large('grow', 240), gap(), padding(0), across('stretch')],
  },
  {
    type: 'spacer',
    label: 'Space',
    holds: false,
    pressed: false,
    help: 'Nothing, as large as it is told: pushes what is round it apart.',
    fields: [size('size', 'Size', 'grow', 'A number of pixels, or all that is left.')],
  },
];

const byType = new Map(NODES.map((one) => [one.type, one]));

/** A kind of part, by its type. */
export const nodeKind = (type: string): NodeKind | undefined => byType.get(type);

const APART = new Set(['children', 'if', 'do']);

/** A part's own fields, without what is in it and what it does. */
export const dataOfNode = (node: ScreenNode): ComponentData =>
  Object.fromEntries(
    Object.entries(node).filter(([name, value]) => !APART.has(name) && value !== undefined),
  ) as ComponentData;

/** How a screen is shown, without its name, its theme and its tree. */
export const dataOfScreen = (one: ScreenData): ComponentData => {
  const { name: _name, theme: _theme, root: _root, ...shows } = one;
  return shows as ComponentData;
};

/** Every part of a screen with where it is: the places from the root down. The root comes first. */
export function* nodesOf(
  root: ScreenNode,
  at: readonly number[] = [],
): Generator<readonly [ScreenNode, readonly number[]]> {
  yield [root, at];
  for (const [i, child] of (root.children ?? []).entries()) yield* nodesOf(child, [...at, i]);
}

/** The part at a place, or undefined where there is none. */
export function nodeAt(root: ScreenNode, at: readonly number[]): ScreenNode | undefined {
  let node: ScreenNode | undefined = root;
  for (const i of at) node = node?.children?.[i];
  return node;
}

/** The same place as the keys of the project's own tree, for an edit. */
export const nodePath = (id: string, at: readonly number[]): (string | number)[] => [
  'screens',
  id,
  'root',
  ...at.flatMap((i) => ['children', i]),
];

/** A theme with everything in it: the engine's own, the game's over it, and one screen's over that. */
export function themeOf(project: ProjectData, screen?: ScreenData): ComponentData {
  const { settings, theme } = project.game;
  const made: ComponentData = {};
  for (const one of THEME.fields) made[one.name] = one.default;
  /* A game has had an accent for its menus since before it had a theme, and it is the same colour. */
  if (typeof settings['accent'] === 'string') made['accent'] = settings['accent'];
  return { ...made, ...theme, ...screen?.theme };
}

/** What a field is on a part: what the part says, or what the theme does for it, or its own default. */
export function valueOf(
  field: Field,
  node: Readonly<Record<string, unknown>>,
  theme: Readonly<ComponentData>,
): FieldValue {
  const own = node[field.name];
  if (own !== undefined && own !== null) return own as FieldValue;
  return (field.theme === undefined ? field.default : theme[field.theme]) ?? null;
}

/** The field of the theme a button has its colour from, which goes by its look. Nothing for any other part. */
export const colorOfLook = (node: ScreenNode): string | undefined =>
  node.type !== 'button' ? undefined : node['look'] === 'main' ? 'accent' : 'button';

/** A part's fields with what each is where nothing is said: for an editor, which shows what is and not that nothing was said. */
export const fieldsOfNode = (
  kind: NodeKind,
  theme: Readonly<ComponentData>,
  node: ScreenNode,
): Field[] =>
  kind.fields.map((one) => {
    /* A button with parts on it says what they say, and no word of its own that nobody wrote. */
    if (one.name === 'text' && (node.children?.length ?? 0) > 0) return { ...one, default: '' };
    if (one.name === 'size' && node.type === 'text')
      return { ...one, default: theme[String(node['style'] ?? 'text')] ?? null };
    const from = one.theme ?? (one.name === 'color' ? colorOfLook(node) : undefined);
    return from === undefined ? one : { ...one, default: theme[from] ?? null };
  });

/** A screen somebody starts from: a shade, a panel, a title, a line, and a button that closes it. `id` is what it will be called. */
export const createScreen = (name: string, id: string): ScreenData => ({
  name,
  holds: true,
  root: {
    type: 'panel',
    width: 'grow',
    height: 'grow',
    align: 'center',
    justify: 'center',
    color: '#05070b',
    opacity: 0.6,
    lineWidth: 0,
    radius: 0,
    lifted: false,
    children: [
      {
        type: 'panel',
        width: 420,
        children: [
          { type: 'text', style: 'title', text: name },
          { type: 'text', text: 'What it is about.', width: 'grow' },
          {
            type: 'button',
            look: 'main',
            text: 'Close',
            do: [{ type: 'screen', item: id, how: 'hide' }],
          },
        ],
      },
    ],
  },
});
