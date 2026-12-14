/**
 * The sky, the light, the air and the look of a scene: one kind, so a scene's `world` is read, checked and
 * shown the way a component is.
 */
import { PATTERNS } from './patternNames.ts';
import { asset, choice, color, number, toggle, vector, when } from './fields.ts';
import type { Field, Kind } from './fields.ts';
import { PICTURE_FIELDS } from './pictureTable.ts';

/** Some of the fields of a world, under one heading. */
export interface WorldGroup {
  readonly label: string;
  readonly fields: readonly Field[];
}

const DRAWN = when('sky', 'day');
const PLAIN = when('sky', 'plain');
const SHOWN = when('sky', 'picture');

/** The fields of a world under the headings an editor shows them by. */
export const WORLD_GROUPS: readonly WorldGroup[] = [
  {
    label: 'Sky',
    fields: [
      choice(
        'sky',
        'Sky',
        { day: 'A real sky, with a time of day', plain: 'Two plain colours', picture: 'A picture' },
        'day',
        'A real sky lights the scene by the hour. Plain colours stay as they are.',
      ),
      number('hour', 'Hour', 15, 'The time of day, from 0 to 24.', {
        min: 0,
        max: 24,
        step: 0.1,
        ...DRAWN,
      }),
      number('dayLength', 'A day lasts', 0, 'Seconds for the sun to go round. 0 stops the clock.', {
        min: 0,
        max: 86400,
        unit: 's',
        ...DRAWN,
      }),
      number('north', 'North', 0, 'Turns the path of the sun.', {
        min: -180,
        max: 180,
        unit: '°',
        ...DRAWN,
      }),
      number('clouds', 'Clouds', 0.35, 'How much of the sky they cover.', {
        min: 0,
        max: 1,
        step: 0.05,
        ...DRAWN,
      }),
      asset(
        'skyPicture',
        'Picture',
        null,
        'The whole sky in one picture, twice as wide as it is high. An .hdr file lights the scene as well as it was.',
        { asset: 'image', ...SHOWN },
      ),
      number('skyStrength', 'How bright', 1, 'Of the picture, and of the light it gives.', {
        min: 0.05,
        max: 10,
        step: 0.05,
        ...SHOWN,
      }),
      toggle(
        'skySun',
        'Sun as in the picture',
        true,
        'The sun shines from where the picture is brightest.',
        SHOWN,
      ),
      color('top', 'Above', '#5b8fd9', 'The colour straight up.', PLAIN),
      color('horizon', 'At the horizon', '#c5d8ee', 'The colour far away, and of the haze.', PLAIN),
    ],
  },
  {
    label: 'Light',
    fields: [
      number('sun', 'Sunlight', 1, 'How strong the sun and the moon are.', {
        min: 0,
        max: 5,
        step: 0.05,
      }),
      vector(
        'sunAt',
        'Sun from',
        [0.4, 0.8, 0.45],
        'The direction the light comes from.',
        when('sky', 'plain', 'picture'),
      ),
      color(
        'sunColor',
        'Sun colour',
        '#fff1dc',
        'The colour of the light.',
        when('sky', 'plain', 'picture'),
      ),
      number('ambient', 'Light from the sky', 1, 'How bright the shade is.', {
        min: 0,
        max: 5,
        step: 0.05,
      }),
      number(
        'shadows',
        'Shadows reach',
        45,
        'How far from the camera the sun casts shadows. Less is sharper.',
        { min: 5, max: 400, unit: 'm' },
      ),
    ],
  },
  {
    label: 'Air',
    fields: [
      number('fog', 'Haze', 0.15, 'How soon the distance fades.', { min: 0, max: 1, step: 0.01 }),
      choice(
        'weather',
        'Weather',
        { clear: 'Clear', rain: 'Rain', storm: 'Storm', snow: 'Snow' },
        'clear',
        'What falls from the sky.',
      ),
      number(
        'thickness',
        'Light shows in it',
        0,
        'Haze that the sun and the lamps are seen in: beams through a window, a glow round a lantern.',
        { min: 0, max: 1, step: 0.01 },
      ),
      number(
        'thicknessGlow',
        'Glows towards the light',
        0.6,
        '0 glows alike all round, and near 1 only where you look into the light.',
        { min: -0.9, max: 0.9, step: 0.05 },
      ),
      number('wind', 'Wind', 0.4, 'How hard it blows through grass, smoke and waves.', {
        min: 0,
        max: 3,
        step: 0.05,
      }),
    ],
  },
  {
    label: 'Look',
    fields: [
      number('exposure', 'Brightness', 1, 'Of the whole picture.', {
        min: 0.1,
        max: 5,
        step: 0.05,
      }),
      number('bloom', 'Bloom', 0.25, 'How far bright things spill over.', {
        min: 0,
        max: 2,
        step: 0.05,
      }),
      number(
        'glowFrom',
        'Bloom begins at',
        1,
        'How bright a thing has to be before it spills over: 1 is brighter than white paint in this light, less takes in paint as well.',
        { min: 0.1, max: 6, step: 0.05 },
      ),
      number('vignette', 'Dark corners', 0.15, 'How dark the edges are.', {
        min: 0,
        max: 1,
        step: 0.05,
      }),
      number('saturation', 'Colourfulness', 1, '0 is black and white.', {
        min: 0,
        max: 2,
        step: 0.05,
      }),
      number('contrast', 'Contrast', 1, 'How far the light and the dark are apart.', {
        min: 0.5,
        max: 1.8,
        step: 0.05,
      }),
      number('warmth', 'Warmth', 0, 'Blue below 0, amber above.', { min: -1, max: 1, step: 0.05 }),
      number('tint', 'Green or pink', 0, 'Green below 0, pink above.', {
        min: -1,
        max: 1,
        step: 0.05,
      }),
      number(
        'adapt',
        'Eyes adjust',
        0,
        'A dark place opens up after a moment, and a bright one dims.',
        {
          min: 0,
          max: 1,
          step: 0.05,
        },
      ),
      number(
        'evenness',
        'Shade beside sun',
        0,
        'Lifts what is in the shade and holds what is in the sun, each where it is. About 0.5 is a photograph.',
        { min: 0, max: 1, step: 0.05 },
      ),
      number('grain', 'Film grain', 0, 'The speckle of film.', { min: 0, max: 1, step: 0.05 }),
      number(
        'fringe',
        'Colour fringes',
        0,
        'Edges part into colours toward the corners, as through a cheap lens.',
        {
          min: 0,
          max: 1,
          step: 0.05,
        },
      ),
    ],
  },
  {
    label: 'World',
    fields: [
      number(
        'gravity',
        'Gravity',
        18,
        "How fast things fall. The Earth's is 9.8, and games are usually quicker.",
        { min: 0, max: 100, step: 0.5 },
      ),
      number(
        'floor',
        'Below',
        -30,
        'Whatever falls under this height is gone, and a player starts again.',
        { min: -10000, max: 10000, unit: 'm' },
      ),
      asset('music', 'Music', null, 'A sound played again and again while the scene lasts.', {
        asset: 'sound',
      }),
      number('musicVolume', 'Music volume', 0.5, '0 is silent.', { min: 0, max: 1, step: 0.01 }),
      toggle(
        'ground',
        'Endless floor',
        false,
        'A plain floor at height 0 that nothing falls through.',
      ),
      color(
        'groundColor',
        'Floor colour',
        '#6f8f5a',
        'Of the endless floor.',
        when('ground', true),
      ),
      choice(
        'groundPattern',
        'Floor pattern',
        { none: 'Plain', ...PATTERNS },
        'none',
        'What it is made of.',
        when('ground', true),
      ),
    ],
  },
];

/** The fields of a world: its sky, its light, its weather and its water. */
export const WORLD: Kind = {
  type: 'world',
  label: 'World',
  help: 'The sky, the light, the air and the look of the scene.',
  fields: WORLD_GROUPS.flatMap((group) => group.fields),
};

/** What a player may set for the whole game, in `game.json`. */
export const SETTINGS: Kind = {
  type: 'settings',
  label: 'Game settings',
  help: 'How the game is shown and played on every screen.',
  fields: [
    choice(
      'quality',
      'Quality',
      { auto: 'Chosen for the device', low: 'Low', medium: 'Medium', high: 'High' },
      'auto',
      'How much work a frame is. Chosen for the device is right for almost every game.',
    ),
    choice(
      'screen',
      'On a phone',
      { any: 'Either way up', landscape: 'On its side', portrait: 'Upright' },
      'any',
      'Which way a phone is held.',
    ),
    toggle(
      'pointer',
      'Hides the pointer',
      false,
      'Keeps the mouse in the game, for looking around. Escape gives it back.',
    ),
    toggle('pause', 'Can be paused', true, 'Escape stops the game and shows a menu.'),
    toggle(
      'touch',
      'Buttons on a touch screen',
      true,
      'Draws a stick and buttons where there is no keyboard.',
    ),
    color('accent', 'Accent', '#f5a524', 'The colour of the menus and the bars.'),
    asset('icon', 'Icon', null, 'A square picture for the installed app and the stores.', {
      asset: 'image',
    }),
    asset('cover', 'Cover', null, 'The picture that stands for the game.', { asset: 'image' }),
    ...PICTURE_FIELDS,
  ],
};
