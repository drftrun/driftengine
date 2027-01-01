import { checkLight, lightFile } from '../light/light.ts';
import { Refusal, defineTask } from '../task.ts';

export const light = defineTask({
  name: 'light',
  about: "A level's light baked into it, with no other program",
  takes: '<level.drft>',
  examples: [
    'driftengine light level.drft --lights lights.json -o public/level.drft',
    'driftengine light level.drft --lights lights.json --rays 32 --density 6',
    'driftengine light level.drft --lights lights.json --grade grade.json',
    'driftengine light level.drft --lights lights.json --changed',
    'driftengine light public/level.drft --check --lights lights.json',
  ],
  notes: [
    'Without --lights the lamps in the file itself shine. A lights.json says it in the terms the game draws with:',
    '  { "sun": { "toward": [0.4, 1, 0.3], "color": [3, 2.7, 2.3], "bake": "bounce" },',
    '    "sky": { "above": [0.4, 0.5, 0.7], "below": [0.2, 0.2, 0.2] },',
    '    "lamps": [{ "x": 2, "y": 2.4, "z": 1, "r": 3, "g": 2, "b": 1, "radius": 8, "sourceRadius": 0.05, "group": "candles" }],',
    '    "meshes": { "floor*": { "density": 2 }, "curtain": { "role": "around" } } }',
    '  "layout": "corners" keeps a mesh\'s light at its points and on no page: cornerLightOf of @driftengine/drft reads it.',
    '  A mesh\'s "density" is times --density: 2 is twice as fine as the rest, and not two texels a metre.',
    "  What a wall gives back is the colour of its points times its picture, as it is drawn. A material's colour alone is not seen.",
    'What is shut now and moves in the game, a door or a shutter, stops light as a box and is in no file that comes of it:',
    '  { "blockers": [{ "at": [2, 1, 0], "size": [1, 2, 0.05], "turn": 90 }] }. One with a shape of its own is a model for --only.',
    '  Lamps out of another program with a very large radius want "falloff": "inverseSquare" beside those, or none of them fades.',
    '  Places in the air of your own, in a shaft or on a stair: "samples": { "at": [[2, 1.6, 4], [2, 4.6, 4]] }.',
    'A wall built from code is laid out best by whoever built it: lightmapUvs of its own, its pieces flat and in metres, are taken',
    '  as they are. "meshes": { "wall": { "layout": "charts" } } has them worked out all the same, and "shared" lets pieces lie on each other.',
    'What was traced is kept. A new --grade makes new pages of it in a second:',
    '  { "strength": { "sky": 1.4, "candles": 0.7 }, "tint": { "bounce": [0.9, 1, 1.05] }, "limit": 4, "least": 0.01 }',
    '  Light that went from one yellow wall to the next six times is red. That tint on what the walls give back takes it out again.',
    '  "switched": ["shop", "office"] in it has those groups of lamps go on and off by themselves in the game: every wall has the one that lights it most over its own light,',
    '  and a floor that goes from one to the other is cut there. The loader has them by name: level.lightSwitches.shop.strength = 0.',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'The .drft to write. Beside you, as level.lit.drft, where left out',
    },
    lights: {
      kind: 'text',
      about: 'A file that says what shines, and what is special about which mesh',
    },
    grade: {
      kind: 'text',
      about:
        'A file with a strength and a tint for each part of the light, a limit and a least light',
    },
    density: { kind: 'number', least: 0.01, about: 'Texels a metre: 12 where left out' },
    page: {
      kind: 'number',
      least: 64,
      most: 8192,
      about: 'The longest side of a page: 2048 where left out',
    },
    pages: { kind: 'number', least: 1, about: 'The most pages: 16 where left out' },
    'when-full': {
      kind: 'choice',
      of: ['more pages', 'fewer texels'],
      about: 'What gives where a page is full',
    },
    rays: {
      kind: 'number',
      least: 1,
      about: 'Rays a texel: 32 to look, 256 for good, which is what it is where left out',
    },
    bounces: { kind: 'number', least: 0, about: 'How often light is given on: 6 where left out' },
    around: {
      kind: 'many',
      about: 'A level beside this one: it shades and gives light back, and gets none',
    },
    only: { kind: 'many', about: 'A model that is there for the bake alone: a door that is shut' },
    samples: {
      kind: 'text',
      about:
        'Metres between the places in the air whose light is kept for whoever walks there, or none. 1.5 where left out',
    },
    parts: {
      kind: 'text',
      about: 'Where to keep what was traced, instead of in node_modules/.cache: a file',
    },
    changed: {
      kind: 'flag',
      about:
        'Trace only what changed since the last time, and what is round it: for while you work on it',
    },
    reach: {
      kind: 'number',
      least: 0.1,
      about: 'How far round that is, in metres: 3 where left out',
    },
    threads: { kind: 'number', least: 0, about: 'Threads to trace on: all but one where left out' },
    seed: { kind: 'number', about: 'Another number gives other noise' },
    exact: {
      kind: 'flag',
      about:
        'Keep the pages to the last bit: half as large again, for half a hundredth of the light nobody sees',
    },
    smallest: {
      kind: 'flag',
      about: 'Pack all of it once more, for a file that is downloaded. For engines from 4.35.0',
    },
    check: {
      kind: 'flag',
      about:
        'Bake nothing: say whether its light still lies where it was baked. Ends with 1 where it does not',
    },
  },
  async run({ given, options, root }) {
    const [level] = given;
    if (level === undefined)
      throw new Refusal('No level was named', {
        fix: 'driftengine light level.drft --lights lights.json',
      });
    return options.check === true
      ? await checkLight(level, options, root)
      : { ...(await lightFile(level, options, root)) };
  },
});
