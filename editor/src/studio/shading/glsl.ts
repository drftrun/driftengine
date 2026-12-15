/** GLSL as the code editor colours and completes it: the language, and what a shader of a game is given. */
import { autocompletion } from '@codemirror/autocomplete';
import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { StreamLanguage } from '@codemirror/language';
import type { StreamParser } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { tags } from '@lezer/highlight';

const KEYWORDS = new Set(
  'const uniform in out inout if else for while do return break continue discard struct true false switch case default'.split(
    ' ',
  ),
);
const TYPES = new Set(
  'void bool int uint float vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D Surface'.split(
    ' ',
  ),
);

/** What is there without being written, and what it is. */
const GIVEN: Readonly<Record<string, readonly [signature: string, about: string]>> = {
  time: ['float', 'Seconds since the game began.'],
  resolution: ['vec2', 'How many pixels the picture is, across and up. In a picture.'],
  sun: ['vec3', 'Which way the sun is. In a sky.'],
  scene: ['vec3 (vec2 uv)', 'What was drawn there, as light. In a picture.'],
  depth: ['float (vec2 uv)', 'How far away that is, in metres. In a picture.'],
  random: [
    'float (vec2 or vec3 at)',
    'A number from 0 to 1 that is always the same for the same place.',
  ],
  noise: [
    'float (vec2 or vec3 at)',
    'The same, going softly from place to place: bumps one apart, from 0 to 1.',
  ],
  clouds: ['float (vec3 at)', 'Five sizes of noise in one, from 0 to 1.'],
  turned: ['vec2 (vec2 at, float angle)', 'A place turned round the middle, in radians.'],
  luma: ['float (vec3 color)', 'How bright a colour is to the eye.'],
  toSrgb: ['vec3 (vec3 light)', 'Light as the numbers of a picture.'],
  fromSrgb: ['vec3 (vec3 color)', 'The numbers of a picture as light.'],
  PI: ['float', '3.14159…'],
};
const SURFACE: Readonly<Record<string, readonly [type: string, about: string]>> = {
  color: ['vec3', 'Its colour, as light: what it was before this shader, until it is said.'],
  roughness: ['float', '0 is a mirror, 1 is chalk.'],
  metalness: ['float', '1 is bare metal.'],
  normal: ['vec3', 'Which way it faces, in the world.'],
  glow: ['vec3', 'Light of its own, added to what falls on it.'],
  alpha: [
    'float',
    'How much of what is behind it is hidden. Said at all, it is drawn as something seen through.',
  ],
  position: ['vec3', 'Where the point is in the world, in metres.'],
  uv: ['vec2', 'Where it is on the surface, as a picture would lie on it.'],
  eye: ['vec3', 'The way from here to whoever looks.'],
};
const BUILT =
  'abs acos all any asin atan ceil clamp cos cross dFdx dFdy degrees distance dot equal exp exp2 faceforward floor fract fwidth inversesqrt length log log2 max min mix mod normalize pow radians reflect refract round sign sin smoothstep sqrt step tan texture textureLod trunc'.split(
    ' ',
  );

const parser: StreamParser<{ comment: boolean }> = {
  name: 'glsl',
  startState: () => ({ comment: false }),
  token(stream, state) {
    if (state.comment) {
      if (stream.skipTo('*/')) {
        stream.match('*/');
        state.comment = false;
      } else stream.skipToEnd();
      return 'comment';
    }
    if (stream.eatSpace()) return null;
    if (stream.match('//')) {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match('/*')) {
      state.comment = true;
      return 'comment';
    }
    if (stream.match(/^#\w+/)) return 'meta';
    if (stream.match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?[uf]?/i)) return 'number';
    if (stream.match(/^[A-Za-z_]\w*/)) {
      const word = stream.current();
      if (TYPES.has(word)) return 'typeName';
      if (KEYWORDS.has(word)) return 'keyword';
      return stream.peek() === '(' ? 'functionName' : 'variableName';
    }
    stream.next();
    return 'operator';
  },
  tokenTable: { functionName: tags.function(tags.variableName) },
  languageData: { commentTokens: { line: '//', block: { open: '/*', close: '*/' } } },
};

const said = (label: string, type: string, detail: string, info: string): Completion => ({
  label,
  type,
  detail,
  info,
});

function complete(context: CompletionContext): CompletionResult | null {
  const part = context.matchBefore(/\b\w+\.\w*/);
  if (part !== null) {
    const text = context.state.doc.toString();
    const name = part.text.slice(0, part.text.indexOf('.'));
    if (!new RegExp(`\\bSurface\\s+${name}\\b`).test(text)) return null;
    return {
      from: part.from + name.length + 1,
      options: Object.entries(SURFACE).map(([label, [type, about]]) =>
        said(label, 'property', type, about),
      ),
    };
  }
  const word = context.matchBefore(/\w+/);
  if (word === null && !context.explicit) return null;
  const written = new Set(context.state.doc.toString().match(/\b[A-Za-z_]\w{2,}\b/g) ?? []);
  return {
    from: word?.from ?? context.pos,
    options: [
      ...Object.entries(GIVEN).map(([label, [type, about]]) =>
        said(label, 'variable', type, about),
      ),
      ...[...KEYWORDS].map((label) => ({ label, type: 'keyword' })),
      ...[...TYPES].map((label) => ({ label, type: 'type' })),
      ...BUILT.map((label) => ({ label, type: 'function' })),
      ...[...written]
        .filter(
          (label) =>
            !(label in GIVEN) &&
            !KEYWORDS.has(label) &&
            !TYPES.has(label) &&
            !BUILT.includes(label) &&
            label !== word?.text,
        )
        .map((label) => ({ label, type: 'text', boost: -1 })),
    ],
  };
}

export const glsl: Extension = [
  StreamLanguage.define(parser),
  autocompletion({ override: [complete] }),
];
