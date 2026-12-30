/** What can be added to a shader that is drawn. */
import { said } from '../pins.ts';
import type { Offer } from '../palette.ts';
import type { NodeLook, PinType } from '../types.ts';
import { EMPTY, FUNCTIONS, GIVEN, MADE, POINT, SAID, shaderPin } from './known.ts';
import { parseShader } from './parse.ts';
import { MAIN, pointIn } from './read.ts';

/** By the kind of shader, what in a sample stands for a place, a flat one and a direction. */
const PLACES = {
  surface: (s: string) => ({ POINT: `${s}.position`, FLAT: `${s}.uv`, AWAY: `${s}.normal` }),
  picture: () => ({ POINT: 'vec3(uv, 0.0)', FLAT: 'uv', AWAY: 'vec3(0.0, 0.0, 1.0)' }),
  sky: () => ({ POINT: 'direction', FLAT: 'direction.xz', AWAY: 'direction' }),
} as const;

/** What there is to add to `source`, or nothing where it cannot be read. */
export function shaderOffers(source: string): readonly Offer[] {
  let tree: ReturnType<typeof parseShader>;
  try {
    tree = parseShader(source);
  } catch {
    return [];
  }
  const main = tree.functions.find(({ name }) => MAIN[name] !== undefined);
  if (main === undefined) return [];
  const s = pointIn(tree) ?? 's';
  const kind = main.name as keyof typeof PLACES;
  const places = PLACES[kind](s);
  const all: Offer[] = [];
  const add = (
    group: string,
    title: string,
    look: NodeLook,
    how: Offer['kind'],
    words: string,
    help: string,
    takes: readonly PinType[] = [],
    gives: PinType | null = null,
  ): void =>
    void all.push({
      id: `${group}/${title}`,
      group,
      title,
      look,
      kind: how,
      source: words.replace(
        /\b(POINT|FLAT|AWAY)\b/g,
        (word) => places[word as keyof typeof places],
      ),
      help,
      takes,
      gives,
    });

  if (kind === 'surface') {
    for (const name of SAID) {
      const { title, type, help } = POINT[name]!;
      const was = name === 'glow' ? '+=' : '=';
      const start =
        name === 'normal'
          ? `normalize(${s}.normal)`
          : name === 'alpha'
            ? '1.0'
            : (EMPTY[type] ?? '0.0');
      add(
        'Make it',
        name === 'glow' ? 'Add to glow' : `Set ${title.toLowerCase()}`,
        'keep',
        'step',
        `${s}.${name} ${was} ${start};`,
        help,
        [type],
      );
    }
    add(
      'Make it',
      'Discard',
      'choose',
      'step',
      'if (false) {\n  discard;\n}',
      'Nothing is there where something is so. Its shadow stays whole.',
      ['flag'],
    );
  } else
    add(
      'Make it',
      'Result',
      'choose',
      'step',
      'return vec3(0.0);',
      'What is seen there, as light.',
      ['three'],
    );

  for (const { name, type } of tree.settings)
    if (type !== 'sampler2D')
      add(
        'Settings',
        said(name),
        'know',
        'value',
        name,
        'A setting of this shader.',
        [],
        shaderPin(type),
      );
  for (const [title, words, help] of [
    [
      'A new number',
      'uniform float strength; // 0.5, 0 to 1: how much of it',
      'A number whoever wears it can set, and rules and timelines can change.',
    ],
    [
      'A new color',
      'uniform vec3 tint; // #35e0b0: its colour',
      'A colour whoever wears it can choose.',
    ],
    [
      'A new switch',
      'uniform bool on; // yes: whether it is there',
      'Yes or no, for whoever wears it.',
    ],
    [
      'A new picture',
      'uniform sampler2D map; // a picture',
      'A picture of the project, to look something up in.',
    ],
  ] as const)
    add('Settings', title, 'event', 'flow', words, help);

  if (kind === 'surface')
    for (const [name, one] of Object.entries(POINT))
      add('The point', one!.title, 'know', 'value', `${s}.${name}`, one!.help, [], one!.type);
  else
    for (const { name, type } of main.takes)
      add(
        'The point',
        said(name),
        'know',
        'value',
        name,
        'Where it is asked about.',
        [],
        shaderPin(type),
      );
  for (const [name, one] of Object.entries(GIVEN))
    if (
      name === 'time' ||
      (name === 'sun' && kind === 'sky') ||
      (name === 'resolution' && kind === 'picture')
    )
      add('The point', one!.title, 'know', 'value', name, one!.help, [], one!.type);

  const operator = (
    title: string,
    words: string,
    help: string,
    gives: PinType = 'any',
    takes: PinType = 'any',
  ): void => add('Work out', title, 'work', 'value', words, help, [takes, takes], gives);
  operator('Add', '0.0 + 0.0', 'The two together.');
  operator('Subtract', '0.0 - 0.0', 'One less the other.');
  operator(
    'Multiply',
    '0.0 * 1.0',
    'One times the other. A colour times a number is that much brighter.',
  );
  operator('Divide', '0.0 / 1.0', 'One in so many parts.');
  operator('Greater than', '0.0 > 0.0', 'Whether one is more than the other.', 'flag');
  operator('Less than', '0.0 < 0.0', 'Whether one is less than the other.', 'flag');
  operator('And', 'true && true', 'Whether both are so.', 'flag', 'flag');
  operator('Or', 'true || false', 'Whether one of them is so.', 'flag', 'flag');
  add(
    'Work out',
    'Choose',
    'know',
    'value',
    'true ? 1.0 : 0.0',
    'One where something is so, and the other where it is not.',
    ['flag', 'any', 'any'],
    'any',
  );
  if (kind === 'surface')
    add(
      'Patterns',
      'Bright at the edge',
      'work',
      'value',
      `pow(1.0 - max(dot(${s}.normal, ${s}.eye), 0.0), 3.0)`,
      '1 where a surface turns away from whoever looks, and 0 where it faces them.',
      [],
      'number',
    );

  const drawn = kind === 'picture' ? [] : ['scene', 'depth'];
  for (const [name, one] of Object.entries(FUNCTIONS)) {
    if (one === undefined || drawn.includes(name)) continue;
    const sample = name === 'scene' ? 'scene(uv)' : name === 'depth' ? 'depth(uv)' : one.as;
    if (sample === undefined) continue;
    add(
      one.group,
      one.title,
      'know',
      'value',
      sample,
      one.help,
      one.takes.map(([, type]) => type),
      one.gives === 'same' ? 'any' : one.gives,
    );
  }
  for (const { name, type } of tree.settings)
    if (type === 'sampler2D')
      add(
        'Pictures',
        `${said(name)}, looked up`,
        'know',
        'value',
        `texture(${name}, FLAT).rgb`,
        'What the picture has at a place.',
        ['pair'],
        'three',
      );
  for (const [name, { title, type, names }] of Object.entries(MADE) as [
    string,
    NonNullable<(typeof MADE)[string]>,
  ][])
    if (names.length > 1)
      add(
        'Together and apart',
        title,
        'know',
        'value',
        `${name}(${names.map(() => '0.0').join(', ')})`,
        'Numbers put together: a colour, a place or a direction.',
        names.map(() => 'number'),
        type,
      );
  for (const [part, type] of [
    ['x', 'number'],
    ['y', 'number'],
    ['z', 'number'],
    ['xy', 'pair'],
    ['xz', 'pair'],
    ['rgb', 'three'],
  ] as const)
    add(
      'Together and apart',
      part,
      'know',
      'value',
      `vec4(0.0).${part}`,
      'A part of something of several numbers.',
      ['any'],
      type,
    );
  for (const { name, takes, gives } of tree.functions)
    if (MAIN[name] === undefined)
      add(
        'Written here',
        said(name),
        'know',
        'value',
        `${name}(${takes.map(({ type }) => EMPTY[shaderPin(type)] ?? '0.0').join(', ')})`,
        'A function of this shader.',
        takes.map(({ type }) => shaderPin(type)),
        shaderPin(gives),
      );

  add(
    'Choose',
    'If',
    'choose',
    'step',
    'if (true) {\n}',
    'One way where something is so, and another where it is not.',
    ['flag'],
  );
  add(
    'Choose',
    'Repeat',
    'again',
    'step',
    'for (int i = 0; i < 4; i++) {\n}',
    'The same a few times. Keep it short: it runs for every point of every picture.',
  );
  add(
    'Keep',
    'Name a number',
    'keep',
    'step',
    'float it = 0.0;',
    'A name for a number that is used more than once.',
    ['number'],
  );
  add(
    'Keep',
    'Name a color',
    'keep',
    'step',
    'vec3 it = vec3(0.0);',
    'A name for a colour, a place or a direction that is used more than once.',
    ['three'],
  );
  return all;
}
