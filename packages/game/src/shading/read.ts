/**
 * A shader as a file of a project: GLSL with one function, and its settings said where they are declared.
 *
 * ```glsl
 * // Force field
 * // Energy that gathers at the edges.
 *
 * uniform float speed; // 1, 0 to 5: how fast it moves
 * uniform vec3 tint;   // #35e0b0: its colour
 *
 * void surface(inout Surface s) { … }
 * ```
 *
 * The first words are its name and what it does. Each uniform is a field in the editor, with what it starts as, what it may be
 * and what it is for, and a thing of the game that rules, timelines and code can change. Which function is there says what the
 * shader is: `surface` is what something is made of, `picture` is drawn over the whole screen, and `sky` is the sky.
 */
export type ShaderKind = 'surface' | 'picture' | 'sky';

/** Something that can be set. */
export interface Setting {
  readonly name: string;
  readonly type: 'number' | 'integer' | 'toggle' | 'color' | 'vector' | 'picture';
  /** What it starts as: a number, a switch, `#rrggbb`, three numbers, or null for a picture. */
  readonly value: number | boolean | string | readonly number[] | null;
  readonly min?: number;
  readonly max?: number;
  readonly help: string;
  /** Where its numbers are among the shader's, in floats. A picture has none, and its place among the pictures. */
  readonly at: number;
}

/** A shader of a game as its file says it: what it is called, what kind it is, and its settings. */
export interface ShaderFile {
  /** Its path in the project, `shaders/force-field.glsl`. */
  readonly path: string;
  /** What a thing that wears it has in its components: `forceField`. */
  readonly type: string;
  readonly name: string;
  readonly about: string;
  readonly kind: ShaderKind;
  readonly settings: readonly Setting[];
  /** The text with its uniforms taken out, each line where it was. */
  readonly body: string;
}

/** What is wrong with a shader, on which line, and which of the two compilers said so. */
export interface ShaderProblem {
  readonly path: string;
  /** Counted from 1. */
  readonly line: number;
  readonly message: string;
  /** Which of the two compilers said it, where one did. */
  readonly by?: 'webgl2' | 'webgpu';
}

/** How many numbers a shader can be given. A surface's go with its material, where there is room for six. */
export const ROOM: Readonly<Record<ShaderKind, number>> = { surface: 6, picture: 32, sky: 32 };
export const PICTURES: Readonly<Record<ShaderKind, number>> = { surface: 4, picture: 4, sky: 4 };
/** How many of them a setting takes. A surface's colour goes as one, since it has so few. */
const TAKES = { number: 1, integer: 1, toggle: 1, color: 1, vector: 3, picture: 0 } as const;

const KINDS: Readonly<Record<ShaderKind, RegExp>> = {
  surface: /\bvoid\s+surface\s*\(\s*inout\s+Surface\s+\w+\s*\)/,
  picture: /\bvec3\s+picture\s*\(\s*(?:in\s+)?vec2\s+\w+\s*\)/,
  sky: /\bvec3\s+sky\s*\(\s*(?:in\s+)?vec3\s+\w+\s*\)/,
};
const UNIFORM =
  /^\s*uniform\s+(?:lowp\s+|mediump\s+|highp\s+)?(\w+)\s+(\w+)\s*;\s*(?:\/\/\s*(.*))?$/;
/** Names the shader is given, which a setting cannot have as well. */
const GIVEN = new Set([
  ...['time', 'resolution', 'amount', 'sun', 'scene', 'depth', 'picture', 'surface', 'sky', 'main'],
  ...[
    'PI',
    'random',
    'noise',
    'clouds',
    'turned',
    'fromSrgb',
    'toSrgb',
    'luma',
    'heldColor',
    'texture',
  ],
]);

/** Whether a path of a project is a shader: `shaders/<name>.glsl`, one folder deep. */
export const isShader = (path: string): boolean => /^shaders\/[\w-]+\.glsl$/.test(path);

/** `shaders/force-field.glsl` as a component is called: `forceField`. */
export const typeOf = (path: string): string =>
  path
    .replace(/^shaders\//, '')
    .replace(/\.glsl$/, '')
    .replace(/[-_\s]+(\w)/g, (_, next: string) => next.toUpperCase())
    .replace(/^\W*\d*/, '')
    .replace(/^./, (one) => one.toLowerCase());

/** The text with what is inside its comments blanked, so that a word in one is not taken for code. */
const withoutComments = (text: string): string =>
  text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (one) => one.replace(/[^\n]/g, ' '));

const numbers = (said: string): number[] =>
  said
    .split(/[\s,]+/)
    .flatMap((one) => (one !== '' && Number.isFinite(Number(one)) ? [Number(one)] : []));

/** A shader read out of its file, or what is wrong with it. */
export function readShader(path: string, text: string): ShaderFile | readonly ShaderProblem[] {
  const problems: ShaderProblem[] = [];
  const say = (line: number, message: string): void => void problems.push({ path, line, message });
  const lines = text.split('\n');
  const words: string[] = [];
  for (const line of lines) {
    const said = /^\s*\/\/\s?(.*)$/.exec(line);
    if (said === null) {
      if (words.length > 0 || line.trim() !== '') break;
      continue;
    }
    words.push((said[1] as string).trim());
  }
  const code = withoutComments(text);
  const kinds = (Object.keys(KINDS) as ShaderKind[]).filter((kind) => KINDS[kind].test(code));
  const [kind] = kinds;
  if (kind === undefined)
    say(
      1,
      'It needs one of three functions: void surface(inout Surface s), vec3 picture(vec2 uv) or vec3 sky(vec3 direction).',
    );
  else if (kinds.length > 1)
    say(1, `It has ${kinds.join(' and ')} in it. Each is a file of its own.`);

  const settings: Setting[] = [];
  let at = 0;
  let pictures = 0;
  const body = lines.map((line, i) => {
    const bare = withoutComments(line);
    if (!/^\s*uniform\b/.test(bare)) return line;
    const read = UNIFORM.exec(line);
    if (read === null) {
      say(
        i + 1,
        'A setting is written alone on its line: uniform float speed; // 1, 0 to 5: what it is for',
      );
      return '';
    }
    const [, type, name, note = ''] = read as unknown as [string, string, string, string?];
    if (GIVEN.has(name)) say(i + 1, `${name} is there already, so no setting can be called that.`);
    if (settings.some((one) => one.name === name))
      say(i + 1, `There are two settings called ${name}.`);
    const colon = note.indexOf(':');
    const [said, help] =
      colon < 0 ? [note.trim(), ''] : [note.slice(0, colon).trim(), note.slice(colon + 1).trim()];
    const range = /(-?[\d.]+)\s*(?:to|\.\.)\s*(-?[\d.]+)/.exec(said);
    const first = numbers(said.replace(range?.[0] ?? '', ''));
    const within = range === null ? {} : { min: Number(range[1]), max: Number(range[2]) };
    const own =
      type === 'float' || type === 'int'
        ? ({
            type: type === 'int' ? 'integer' : 'number',
            value: first[0] ?? 0,
            ...within,
          } as const)
        : type === 'bool'
          ? ({ type: 'toggle', value: /\btrue\b|\byes\b|\bon\b/.test(said) } as const)
          : type === 'vec3' && /#[0-9a-f]{6}\b/i.test(said)
            ? ({
                type: 'color',
                value: (/#[0-9a-f]{6}\b/i.exec(said)?.[0] ?? '').toLowerCase(),
              } as const)
            : type === 'vec3'
              ? ({
                  type: 'vector',
                  value: [first[0] ?? 0, first[1] ?? 0, first[2] ?? 0],
                  ...within,
                } as const)
              : type === 'sampler2D'
                ? ({ type: 'picture', value: null } as const)
                : null;
    if (own === null) {
      say(
        i + 1,
        `A setting can be a float, an int, a bool, a vec3 or a sampler2D, and not a ${type}.`,
      );
      return '';
    }
    settings.push({ name, help, ...own, at: own.type === 'picture' ? pictures : at });
    if (own.type === 'picture') pictures += 1;
    else at += TAKES[own.type];
    return '';
  });
  if (kind !== undefined && at > ROOM[kind])
    say(
      1,
      `Its settings are ${at} numbers, and ${kind === 'surface' ? 'a' : 'one for the'} ${kind} has room for ${ROOM[kind]}. A colour or a switch is one, and a direction is three.`,
    );
  if (kind !== undefined && pictures > PICTURES[kind])
    say(1, `It reads ${pictures} pictures, and a ${kind} can read ${PICTURES[kind]}.`);
  if (problems.length > 0 || kind === undefined) return problems;
  const fallback = path.replace(/^.*\/|\.glsl$/g, '').replace(/[-_]+/g, ' ');
  return {
    path,
    type: typeOf(path),
    name: words[0] || fallback.charAt(0).toUpperCase() + fallback.slice(1),
    about: words.slice(1).join(' ').trim(),
    kind,
    settings,
    body: body.join('\n'),
  };
}
