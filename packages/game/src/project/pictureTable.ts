/**
 * How the picture of a game is made: every choice the engine's renderer offers, under the words a maker uses for them.
 *
 * **`auto` is the answer for almost every game**: it is chosen for the device the game is played on, and where it is
 * chosen the numbers move with the engine. Anything else is the maker's, and `quality.ts` hands it over. A test there
 * holds this list to the renderer's own: an option the engine gains is either here or is left out for a reason said aloud.
 */
import { choice, integer, number, toggle, when } from './fields.ts';
import type { Field } from './fields.ts';

/** Some of the settings of a picture, under one heading. */
export interface PictureGroup {
  readonly label: string;
  /** For somebody who knows why they are here: folded away until it is asked for. */
  readonly expert?: boolean;
  readonly fields: readonly Field[];
}

const AUTO = { auto: 'Chosen for the device' } as const;

/** Every setting of a game's picture under the headings an editor shows them by, the ones for experts last. */
export const PICTURE_GROUPS: readonly PictureGroup[] = [
  {
    label: 'Sharpness and edges',
    fields: [
      choice(
        'antialiasing',
        'Antialiasing',
        {
          ...AUTO,
          none: 'None',
          samples: 'Four samples a pixel (MSAA)',
          temporal: 'Over several frames (TAA)',
          rebuilt: 'Drawn smaller and rebuilt (DriftTR)',
        },
        'auto',
        'How stairs along an edge are smoothed. Samples are the cleanest on a still edge, frames the calmest on fine detail that moves. DriftTR is the fastest at a high resolution; it needs WebGPU, and is Over several frames without.',
      ),
      number(
        'rebuiltFrom',
        'Drawn smaller by',
        1.5,
        'Each way. 1.5 draws less than half of the pixels, and 2 a quarter of them.',
        { min: 1.3, max: 2, step: 0.05, unit: '×', ...when('antialiasing', 'rebuilt') },
      ),
      choice(
        'density',
        'Pixels a point',
        {
          ...AUTO,
          '0.75x': 'Three quarters',
          '1x': 'One',
          '1.5x': 'One and a half',
          '2x': 'Two',
          '3x': 'Three',
        },
        'auto',
        'How fine the picture is on a screen with small pixels. One is the fastest, two is as sharp as most screens show.',
      ),
      choice(
        'pixels',
        'Never more than',
        {
          ...AUTO,
          '1M': '1 million pixels (720p)',
          '2M': '2 million (1080p)',
          '4M': '4 million (1440p)',
          '8M': '8 million (4K)',
          all: 'As many as the window has',
        },
        'auto',
        'A large window is drawn at this many and shown larger, so its size does not decide how fast the game is.',
      ),
      toggle(
        'wideRange',
        'High dynamic range',
        false,
        'Lights brighter than white, on a display that has them. Needs WebGPU. Other displays show it as they always did.',
      ),
    ],
  },
  {
    label: 'Colour',
    fields: [
      choice(
        'tone',
        'Tone',
        {
          aces: 'Film, with contrast (ACES)',
          agx: 'Film, soft (AgX)',
          neutral: 'Colours as they were picked',
          shoulder: 'Bright, with soft highlights',
          filmic: 'A curve of your own',
          srgb: 'None: too bright is white',
        },
        'aces',
        'How light brighter than the screen can show becomes a colour it can.',
      ),
      ...(
        [
          ['slope', 'Slope', 0.88, 'How steep the middle is: the contrast.', 0.2, 1.5],
          ['toe', 'Toe', 0.55, 'How soon the shadows give way. Higher is darker.', 0, 1],
          ['shoulder', 'Shoulder', 0.26, 'How soon the highlights are rolled off.', 0, 1],
          ['blackClip', 'Black at', 0, 'How much of the dark is cut to black.', 0, 0.2],
          ['whiteClip', 'White at', 0.04, 'How much of the light is cut to white.', 0, 0.2],
        ] as const
      ).map(([name, label, value, help, min, max]) =>
        number(name, label, value, help, { min, max, step: 0.01, ...when('tone', 'filmic') }),
      ),
    ],
  },
  {
    label: 'Shadows',
    fields: [
      choice(
        'sunShadows',
        'Of the sun',
        { ...AUTO, off: 'None', low: 'Coarse', medium: 'Medium', high: 'Fine', finest: 'Finest' },
        'auto',
        'How finely the shadows of the sun and the moon are drawn.',
      ),
      choice(
        'lampShadows',
        'Of lamps',
        { ...AUTO, off: 'None', low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'auto',
        'For lamps whose own Casts shadows is on.',
      ),
      choice(
        'shadowEdge',
        'Edges',
        { ...AUTO, quick: 'Quick', soft: 'Soft', softest: 'Softest' },
        'auto',
        'How many times the edge of a shadow is looked at to soften it.',
      ),
      choice(
        'glassShadows',
        'Through coloured glass',
        { ...AUTO, off: 'Grey', half: 'Coloured, coarse', full: 'Coloured' },
        'auto',
        'Whether light through glass takes its colour.',
      ),
      choice(
        'occlusion',
        'In corners',
        { ...AUTO, off: 'None', light: 'A little', medium: 'Some', strong: 'A lot' },
        'auto',
        'Ambient occlusion: the dark where things meet, which makes them stand on the ground.',
      ),
      number('occlusionReach', 'Corners reach', 0.5, 'How large a gap is darkened.', {
        min: 0.02,
        max: 5,
        step: 0.05,
        unit: 'm',
      }),
      toggle(
        'occlusionHalf',
        'Corners at half size',
        false,
        'Works the dark in corners out in a quarter of the pixels: a third of the time on a large screen, and hardly a pixel changes.',
      ),
    ],
  },
  {
    label: 'Reflections and bounced light',
    fields: [
      choice(
        'screenReflections',
        'Of what is in the picture',
        { ...AUTO, off: 'None', on: 'On', fine: 'On, longer and finer' },
        'auto',
        'Wet streets and polished floors show what stands on them. Edges are then smoothed over several frames, since it cannot be had with samples.',
      ),
      choice(
        'surroundings',
        'Of the surroundings',
        { ...AUTO, off: 'The sky’s colours', low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'auto',
        'What metal and polish show of the sky and of what is around: photographed once, when a scene starts.',
      ),
      toggle(
        'surroundingsBlur',
        'Blurred by roughness',
        true,
        'A brushed surface shows its surroundings as softly as it would. Takes longer when a scene starts.',
        when('surroundings', 'low', 'medium', 'high'),
      ),
      choice(
        'waterMirror',
        'In water',
        { ...AUTO, off: 'The sky only', half: 'Everything, coarse', full: 'Everything' },
        'auto',
        'Draws the scene a second time, upside down.',
      ),
      choice(
        'bounced',
        'Bounced light',
        {
          ...AUTO,
          off: 'None',
          baked: 'Once, when a scene starts',
          on: 'All the time, traced (DriftRay)',
        },
        'auto',
        'A red wall reddens the floor beside it. Traced, it follows a door that opens and a lamp that moves, and needs WebGPU and a strong graphics card; elsewhere it is done once.',
      ),
    ],
  },
  {
    label: 'Glass, water and air',
    fields: [
      toggle(
        'glassInGlass',
        'Glass behind glass',
        false,
        'Draws see-through things right whatever stands before what, where they cross each other. Costs more.',
      ),
      choice(
        'waterDetail',
        'Waves',
        { ...AUTO, low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'auto',
        'How finely the surface of water is cut.',
      ),
      choice(
        'waterEdge',
        'Edge of water',
        {
          ...AUTO,
          off: 'A straight line',
          quick: 'Foam and wet where it shows most',
          whole: 'All the way round things',
        },
        'auto',
        'Foam, film and wet where water meets things. Each Water says how much.',
      ),
      toggle(
        'underwater',
        'Murky under water',
        true,
        'Colours what is far when the camera is under water.',
      ),
      choice(
        'reliefDetail',
        'Depth in surfaces',
        { ...AUTO, off: 'Flat', low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'auto',
        'How closely a surface with Depth is looked into. Fine has the shadows of lamps in it as well as the sun’s, and coarse has none.',
      ),
      choice(
        'hazeDetail',
        'Light in haze',
        { ...AUTO, off: 'None', low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'auto',
        'How finely the haze that light shows in is drawn, in a scene that has some.',
      ),
      choice(
        'beamDetail',
        'Beams',
        { ...AUTO, low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'auto',
        'How finely the beam of a spot is drawn.',
      ),
    ],
  },
  {
    label: 'For experts',
    expert: true,
    fields: [
      toggle(
        'everywhere',
        'The same on phones',
        false,
        'A phone or a tablet keeps what is chosen for it, except where what you chose is lighter. On, it gets every choice above as it is, and draws clouds as a desk does.',
      ),
      toggle(
        'spare',
        'Spare weak graphics cards',
        true,
        'Known weak ones get less than was asked for, so the game runs.',
      ),
      toggle(
        'effects',
        'Effects on the finished picture',
        true,
        'Off draws straight to the screen: no bloom, no corners, no grade, no reflections. For the weakest devices.',
      ),
      choice(
        'manyLamps',
        'Many lamps at once',
        { ...AUTO, off: 'The nearest few', on: 'All that reach' },
        'auto',
        'Beyond some sixteen lamps near each other, all of them light.',
      ),
      choice(
        'lampFade',
        'How lamps fade',
        { smooth: 'Gently, to the end of their reach', physical: 'As light does' },
        'smooth',
        'As light does is far brighter near the lamp.',
      ),
      integer('lampsAtOnce', 'Lamps on a surface', 16, 'The most that light one thing at a time.', {
        min: 1,
        max: 16,
      }),
      integer(
        'panelsAtOnce',
        'Panels on a surface',
        4,
        'The most light panels that light one thing at a time.',
        {
          min: 1,
          max: 4,
        },
      ),
      number(
        'sunShadowLength',
        'Longest shadow',
        1000,
        'A shadow of the sun fades out over this length.',
        {
          min: 1,
          max: 10000,
          step: 10,
          unit: 'm',
        },
      ),
      number(
        'lowSun',
        'Shadows of a low sun',
        60,
        'How many metres of shadow a metre of height may throw before it fades away.',
        { min: 1, max: 200, step: 1, unit: 'm' },
      ),
      choice(
        'shadowLayers',
        'Shadows over shadows',
        { '1': 'One kept', '2': 'Two kept' },
        '2',
        'Two keep the shadow of a post apart from the shadow of the roof over it.',
      ),
      number(
        'lampDrift',
        'A lamp may sway',
        0.001,
        'How far a lamp moves before the shadows of what stands still are drawn again.',
        { min: 0, max: 1, step: 0.001, unit: 'm' },
      ),
      integer(
        'lampShadowPace',
        'Lamp shadows a frame',
        2,
        'How many of the six sides of a lamp are drawn a frame when it comes near.',
        {
          min: 1,
          max: 48,
        },
      ),
      integer(
        'moverShadowPace',
        'Moving lamp shadows a frame',
        12,
        'The same, for the shadows of what moves.',
        {
          min: 1,
          max: 48,
        },
      ),
      choice(
        'smokeDetail',
        'Smoke and fire',
        { '1': 'Plain', '2': 'Some curl', '3': 'Curled' },
        '3',
        'How much detail is in them.',
      ),
      choice(
        'skin',
        'Skin',
        { plain: 'Soft', deep: 'Softer, with light through it' },
        'plain',
        'For models whose skin says it is skin.',
      ),
      choice(
        'hidden',
        'Skip what is behind walls',
        { off: 'No', low: 'Coarse', medium: 'Medium', high: 'Fine' },
        'off',
        'Worth it in a town or a house with many rooms.',
      ),
      toggle(
        'outside',
        'Skip what is out of view',
        false,
        'Worth it with thousands of separate things. A thing the wind bends far may vanish at the edge.',
      ),
      choice(
        'firstUse',
        'A look that is not ready',
        { wait: 'Wait for it', skip: 'Show it a moment later' },
        'wait',
        'A new look is prepared the first time it is seen. Waiting holds the picture still for a moment.',
      ),
      toggle(
        'trimmed',
        'Lighter surfaces once it runs',
        true,
        'Surfaces that need little are drawn with less, prepared while the game runs. A browser may stand still for a moment at each.',
      ),
      integer('drawsAtOnce', 'Things drawn a frame', 4096, 'Past this, some are not drawn.', {
        min: 256,
        max: 65536,
        step: 256,
      }),
      integer(
        'looksAtOnce',
        'Looks a frame',
        1024,
        'How many times a frame may change surface. Past this, some are not drawn.',
        {
          min: 128,
          max: 8192,
          step: 128,
        },
      ),
    ],
  },
];

/** The same settings in one list. They are part of `SETTINGS`, and are kept in a game's file with the others. */
export const PICTURE_FIELDS: readonly Field[] = PICTURE_GROUPS.flatMap((group) => group.fields);
