/**
 * What a surface is made of: one kind, for a shape that says so itself and for a material that many things are made of.
 *
 * A material is a surface with a name, kept in the project. A shape takes it whole, and a model takes one for each part of
 * it that should look other than its file says.
 */
import { asset, choice, color, number, when } from './fields.ts';
import type { Field, Kind } from './fields.ts';
import { PATTERNS } from './patternNames.ts';
import type { ComponentData, FieldValue, ProjectData } from './types.ts';

/** The patterns and none, for a field that chooses one. */
export const PATTERN_CHOICES: Readonly<Record<string, string>> = { none: 'Plain', ...PATTERNS };
/** Everything a surface can be told. */
export const SURFACE: readonly Field[] = [
  color('color', 'Colour', '#b8bcc4', 'The colour of the surface, or the tint of its picture.'),
  choice(
    'pattern',
    'Pattern',
    PATTERN_CHOICES,
    'none',
    'What it is made of: joints, grain and relief under its own colour. A picture goes over it.',
  ),
  asset('texture', 'Picture', null, 'A picture laid over the surface.', { asset: 'image' }),
  number(
    'tiling',
    'Repeat',
    1,
    'How many times a picture repeats across a metre. For a pattern 1 is its true size, and 2 half of it.',
    { min: 0.01, max: 20, step: 0.1 },
  ),
  number('roughness', 'Roughness', 0.8, '0 is a mirror, 1 is chalk.', {
    min: 0.02,
    max: 1,
    step: 0.01,
  }),
  number('metalness', 'Metal', 0, '0 is paint, wood or cloth, and 1 is bare metal.', {
    min: 0,
    max: 1,
    step: 0.01,
  }),
  choice(
    'finish',
    'Finish',
    {
      plain: 'As it is',
      lacquer: 'Lacquered',
      cloth: 'Cloth',
      brushed: 'Brushed',
      glass: 'Glass',
    },
    'plain',
    'Lacquer is a clear coat over the colour, as on a car. Cloth is bright at its edges, brushed metal stretches its shine, and glass bends what is behind it.',
  ),
  number('coat', 'How much', 0.8, 'Of the lacquer, the sheen or the brushing.', {
    min: 0,
    max: 1,
    step: 0.05,
    ...when('finish', 'lacquer', 'cloth', 'brushed'),
  }),
  color('sheen', 'Sheen', '#ffffff', 'The colour along the edges.', when('finish', 'cloth')),
  number('brushing', 'Brushed along', 0, 'Turns the direction of the brushing.', {
    min: -90,
    max: 90,
    step: 5,
    unit: '°',
    ...when('finish', 'brushed'),
  }),
  number('frost', 'Frost', 0, 'How milky the glass is.', {
    min: 0,
    max: 1,
    step: 0.05,
    ...when('finish', 'glass'),
  }),
  asset('bumps', 'Bumps', null, 'A normal map: light and shade of a relief that is not there.', {
    asset: 'image',
  }),
  number('relief', 'Relief', 1, 'How deep its bumps or the grain of its pattern look.', {
    min: 0,
    max: 4,
    step: 0.1,
  }),
  asset(
    'heights',
    'Heights',
    null,
    'How high each place stands, for Depth: white is the surface and black the deepest. A pattern has heights of its own.',
    { asset: 'image' },
  ),
  number(
    'depth',
    'Depth',
    0,
    'How deep its heights go: the surface is looked into, and what stands up hides what is behind it. For joints, treads and gravel, and nothing anybody could trip over.',
    { min: 0, max: 0.15, step: 0.005, unit: 'm' },
  ),
  number(
    'puddles',
    'Water in it',
    0,
    'How high water stands in that depth: 0 is dry, and 1 is level with the top.',
    { min: 0, max: 1, step: 0.05 },
  ),
  number(
    'mirror',
    'Mirror',
    0,
    'How much of what it reflects is the game itself, for a flat shape: a polished floor, a wet street, a looking glass. Low roughness is sharp, and metal shows the most. The scene is drawn once more for it.',
    { min: 0, max: 1, step: 0.05 },
  ),
  asset(
    'surfaceMap',
    'Surface map',
    null,
    'Shade in red, roughness in green and metal in blue, as model programs save them.',
    { asset: 'image' },
  ),
  asset(
    'glowMap',
    'Glow map',
    null,
    'Where it gives off light, and in what colour, times its Glow.',
    {
      asset: 'image',
    },
  ),
  number(
    'glow',
    'Glow',
    0,
    'Light the surface gives off by itself. It has a halo where that outshines what is lit around it: from about 1.2 at night, 3 indoors and 6 in the sun.',
    {
      min: 0,
      max: 10,
      step: 0.1,
    },
  ),
  number('opacity', 'Opacity', 1, 'Below 1 it can be seen through.', {
    min: 0,
    max: 1,
    step: 0.01,
  }),
];

/** A material, as an editor shows it and a file is checked against. */
export const MATERIAL: Kind = {
  type: 'material',
  label: 'Material',
  help: 'A surface with a name, for as many things as should look the same.',
  fields: SURFACE,
};

const USUAL: Readonly<ComponentData> = Object.fromEntries(
  SURFACE.map((one) => [one.name, one.default]),
);
const worn = new WeakMap<object, Readonly<ComponentData>>();

/** A material with every field it leaves out as it usually is, or null where there is none of that name. */
export function materialOf(
  project: ProjectData,
  id: FieldValue | undefined,
): Readonly<ComponentData> | null {
  if (typeof id !== 'string' || id === '') return null;
  /* A project from before there were any has no list of them. */
  const one = (project.materials as ProjectData['materials'] | undefined)?.[id];
  if (one === undefined) return null;
  let whole = worn.get(one);
  if (whole === undefined) worn.set(one, (whole = { ...USUAL, ...one.surface }));
  return whole;
}

/** The surface of a shape: what it says itself, or the material it names. */
export const surfaceOf = (
  project: ProjectData,
  shape: Readonly<ComponentData>,
): Readonly<ComponentData> => {
  const material = materialOf(project, shape['material']);
  return material === null ? shape : { ...shape, ...material };
};

/**
 * Which parts of a model wear which material, as one field can hold it: `Body=red-paint;Glass=clear`.
 *
 * One line of text and not a list of its own, so that a rule can set it, a prefab can differ in it and another computer can
 * be told of it, as of any other field. A name with one of the two signs in it has them written as a web address would.
 */
export function partsOf(said: FieldValue | undefined): ReadonlyMap<string, string> {
  const parts = new Map<string, string>();
  if (typeof said !== 'string') return parts;
  for (const one of said.split(';')) {
    const at = one.indexOf('=');
    if (at < 0) continue;
    const material = one.slice(at + 1).trim();
    if (material !== '') parts.set(plain(one.slice(0, at).trim()), material);
  }
  return parts;
}

const plain = (said: string): string =>
  said.replace(/%(25|3B|3D)/gi, (_, code: string) =>
    String.fromCharCode(Number.parseInt(code, 16)),
  );

/** The same, to write down. Null where nothing wears anything. */
export function sayParts(parts: ReadonlyMap<string, string>): string | null {
  const said = [...parts]
    .filter(([, material]) => material !== '')
    .map(
      ([name, material]) =>
        `${name.replace(/[%;=]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}=${material}`,
    );
  return said.length === 0 ? null : said.join(';');
}
