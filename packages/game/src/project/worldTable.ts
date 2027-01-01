/**
 * The sky, the light, the air and the look of a scene: one kind, so a scene's `world` is read, checked and
 * shown the way a component is.
 */
import { PATTERNS } from './patternNames.ts';
import {
  asset,
  choice,
  color,
  music,
  noise,
  number,
  text,
  toggle,
  vector,
  when,
} from './fields.ts';
import type { Field, Kind } from './fields.ts';
import { PICTURE_FIELDS } from './pictureTable.ts';
import { letters } from './hudTable.ts';
import { WORD_FIELDS } from './wordsTable.ts';

/** Some of the fields of a world, under one heading. */
export interface WorldGroup {
  readonly label: string;
  readonly fields: readonly Field[];
}

/** Every weather in which something falls. */
const FALLS = ['rain', 'storm', 'snow', 'hail'] as const;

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
      number(
        'stars',
        'Stars',
        1,
        'How many are seen at night: 1 is a clear sky far from any town, 0 is none.',
        { min: 0, max: 5, step: 0.1, ...DRAWN },
      ),
      number('starLight', 'How bright they are', 1, 'Of the stars alone, and not of the moon.', {
        min: 0,
        max: 4,
        step: 0.05,
        ...DRAWN,
      }),
      number(
        'starTwinkle',
        'How much they twinkle',
        0.5,
        'At 0 they stand still, and at 1 each goes out and comes back.',
        { min: 0, max: 1, step: 0.05, ...DRAWN },
      ),
      number(
        'milkyWay',
        'Milky Way',
        0,
        'How much of its band is seen: 1 is a night in a desert.',
        {
          min: 0,
          max: 2,
          step: 0.05,
          ...DRAWN,
        },
      ),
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
    label: 'Baked light',
    fields: [
      asset(
        'bakedLight',
        'The light of still things',
        null,
        'Worked out once and kept in a file: soft shade in corners, and light that goes round them. It costs a game less than lamps do. Whatever moves is lit as ever, and so is a still thing that was changed since.',
        { asset: 'model' },
      ),
      number(
        'bakeTexels',
        'How fine',
        8,
        'Points of light to a metre: 4 for a landscape, 16 for a room.',
        {
          min: 0.5,
          max: 64,
          unit: '/m',
        },
      ),
      toggle(
        'bakeSun',
        'What the sun gives back',
        true,
        'Light that fell on something and goes on from there. The sun itself stays, with its moving shadows.',
      ),
      toggle(
        'bakeSky',
        'The sky',
        true,
        'Not for a scene whose hour goes by: its sky changes and this would not.',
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
        { clear: 'Clear', rain: 'Rain', storm: 'Storm', snow: 'Snow', hail: 'Hail' },
        'clear',
        'What falls from the sky. Nothing of it falls under a roof.',
      ),
      number('fall', 'How hard', 0.7, 'How hard it falls: a drizzle at 0.2, a cloudburst at 1.', {
        min: 0,
        max: 1,
        step: 0.05,
        ...when('weather', ...FALLS),
      }),
      number(
        'fallSize',
        'How large',
        1,
        'Of the drops, the flakes or the stones. 1 is as they are.',
        {
          min: 0.3,
          max: 4,
          step: 0.05,
          ...when('weather', ...FALLS),
        },
      ),
      number('fallSpeed', 'How fast', 1, 'It comes down. 1 is as it does.', {
        min: 0.2,
        max: 3,
        step: 0.05,
        ...when('weather', ...FALLS),
      }),
      number('splashes', 'Splashes', 1, 'Where it lands, 0 for none.', {
        min: 0,
        max: 1,
        step: 0.05,
        ...when('weather', 'rain', 'storm', 'hail'),
      }),
      number(
        'puddles',
        'Puddles',
        0.5,
        'How much of what is level is under water once it is wet.',
        {
          min: 0,
          max: 1,
          step: 0.05,
          ...when('weather', 'rain', 'storm'),
        },
      ),
      number('gathers', 'Snow gathers', 0.85, 'How much of the ground it covers in the end.', {
        min: 0,
        max: 1,
        step: 0.05,
        ...when('weather', 'snow'),
      }),
      number(
        'snowGround',
        'Snow lies',
        0,
        'How much of it there is on the ground whatever the weather, as on a clear winter day.',
        {
          min: 0,
          max: 1,
          step: 0.05,
        },
      ),
      number(
        'weatherTurns',
        'Weather turns in',
        20,
        'How long the ground takes to get wet when a rule changes the weather. What falls begins sooner, and drying and thawing take three times as long.',
        { min: 0, max: 600, unit: 's' },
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
      number(
        'lightning',
        'Lightning',
        4,
        'Strikes a minute, somewhere round whoever looks, each with its thunder.',
        { min: 0, max: 30, step: 1, ...when('weather', 'storm') },
      ),
      number('wind', 'Wind', 0.4, 'How hard it blows through grass, smoke and waves.', {
        min: 0,
        max: 3,
        step: 0.05,
      }),
      choice(
        'carried',
        'The wind carries',
        { none: 'Nothing', dust: 'Dust', sand: 'Sand', leaves: 'Leaves', ash: 'Ash', snow: 'Snow' },
        'none',
        'What it blows past whoever looks, more of it the harder it blows.',
      ),
      noise(
        'weatherSound',
        'The weather',
        'rain',
        'Goes on while it falls, and as loud as it falls hard. Snow is silent unless another sound is chosen.',
        when('weather', ...FALLS),
      ),
      noise('windSound', 'The wind', 'none', 'Goes on, louder the harder it blows.'),
      noise(
        'thunderSound',
        'Thunder',
        'thunder',
        'Heard after each strike, as long after as it is far.',
        when('weather', 'storm'),
      ),
      number('airVolume', 'Loudness', 0.4, 'Of the weather and the wind.', {
        min: 0,
        max: 1,
        step: 0.05,
        fold: 'Sounds',
      }),
    ],
  },
  {
    label: 'Music',
    fields: [
      music('music', 'Music', 'none', 'Goes round for as long as the scene lasts.'),
      music(
        'musicIntro',
        'Before it',
        'none',
        'Played once as the scene begins, and the music follows without a gap.',
      ),
      number('musicVolume', 'Volume', 0.5, '0 is silent.', { min: 0, max: 1, step: 0.01 }),
      number(
        'musicFade',
        'Comes and goes over',
        1.5,
        'From the music before it and to the one after. The same music in the next scene goes on as it is.',
        { min: 0, max: 30, step: 0.1, unit: 's' },
      ),
      toggle('musicLoops', 'Goes round', true, 'Off plays it once.'),
      number(
        'musicFrom',
        'Goes round from',
        0,
        'Where in the piece each round after the first begins, so that an opening is heard once.',
        { min: 0, max: 3600, step: 0.01, unit: 's', ...when('musicLoops', true) },
      ),
      number('musicTo', 'And back at', 0, 'Where a round ends. 0 is the end of the piece.', {
        min: 0,
        max: 3600,
        step: 0.01,
        unit: 's',
        ...when('musicLoops', true),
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
    label: 'Stage',
    fields: [
      toggle(
        'stage',
        'Can be chosen',
        false,
        'Where two scenes or more can be, a screen asks which one before the game begins.',
      ),
      asset('stagePicture', 'Picture', null, 'What stands for it on that screen.', {
        asset: 'image',
        ...when('stage', true),
      }),
      text('stageWords', 'A few words', '', 'Under its name.', when('stage', true)),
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
      { landscape: 'On its side', portrait: 'Upright', any: 'Either way up' },
      'landscape',
      'Which way the picture is turned when the game fills the screen of a phone.',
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
    number('touchSize', 'Their size', 1, '1 is as they are made, 2 twice as large.', {
      min: 0.6,
      max: 2,
      step: 0.05,
      ...when('touch', true),
    }),
    number('touchOpacity', 'How much they show', 0.9, 'Below 1 the game is seen through them.', {
      min: 0.2,
      max: 1,
      step: 0.05,
      ...when('touch', true),
    }),
    choice(
      'touchSide',
      'The stick',
      { left: 'Under the left thumb', right: 'Under the right thumb' },
      'left',
      'The buttons go under the other one.',
      when('touch', true),
    ),
    choice(
      'hud',
      'What lies over it',
      { page: 'Drawn by the page', engine: 'Drawn by the engine' },
      'page',
      'The score, the bars, hints and what is said. The page’s is as sharp as the device. The engine’s is part of the picture: in recordings, under a shader over the screen, and where there is no page.',
    ),
    color('accent', 'Accent', '#f5a524', 'The colour of the menus and the bars.'),
    asset(
      'logo',
      'Logo',
      null,
      'Over the first screen in place of the name, which a screen reader still says.',
      {
        asset: 'image',
        fold: 'Menus',
      },
    ),
    number('logoWidth', 'Width of the logo', 420, 'At most: a narrow screen makes it smaller.', {
      min: 40,
      max: 1600,
      unit: 'px',
      fold: 'Menus',
    }),
    ...letters('menuFace', 'menuFont', { fold: 'Menus' }),
    color('menuInk', 'Their words', '#ffffff', 'The colour of what the menus say.', {
      fold: 'Menus',
    }),
    color(
      'menuShade',
      'Behind them',
      '#07090d',
      'What the game is darkened towards behind a menu.',
      {
        fold: 'Menus',
      },
    ),
    number('menuDim', 'How dark', 0.8, '0 leaves the game as it is behind a menu, 1 hides it.', {
      min: 0,
      max: 1,
      step: 0.01,
      fold: 'Menus',
    }),
    asset('menuPicture', 'A picture behind them', null, 'Over the game and under the menus.', {
      asset: 'image',
      fold: 'Menus',
    }),
    asset('icon', 'Icon', null, 'A square picture for the installed app and the stores.', {
      asset: 'image',
    }),
    asset('cover', 'Cover', null, 'The picture that stands for the game.', { asset: 'image' }),
    music('menuMusic', 'Music of the first screen', 'none', 'Until the game begins.'),
    music('winMusic', 'Music when it is won', 'none', 'None leaves the music of the scene.'),
    music('loseMusic', 'Music when it is lost', 'none', 'None leaves the music of the scene.'),
    text(
      'servers',
      'Servers its code talks to',
      '',
      'Addresses like https://scores.example, one after another. A game published on DriftEngine Studio reaches these and no others, and players see which. Only code of its own can reach any.',
    ),
    number('menuVolume', 'Volume of these three', 0.5, '0 is silent.', {
      min: 0,
      max: 1,
      step: 0.01,
    }),
    ...WORD_FIELDS,
    ...PICTURE_FIELDS,
  ],
};
