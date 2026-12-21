/**
 * A shader of a project as the programs it becomes: what WebGL2 compiles, and what naga turns into WGSL for WebGPU.
 *
 * Both are the same words round the same body. What is given to it, its settings, its time and a few functions everybody
 * writes, is declared before it, and a function that the engine calls stands after it. Every name at the top of a surface is
 * given a beginning of its own by the preprocessor, since it is compiled into the engine's lit shader and lands among the
 * names of that.
 */
import type { Setting, ShaderFile } from './read.ts';

/** Vectors of numbers a picture or a sky is given: its settings first, then what is said of the frame. */
export const HELD = 12;
/** Where the frame's begin, in vectors. `time, amount, width, height`, then what each kind needs. */
export const FRAME_AT = 8;

/** What everybody writes sooner or later, so that nobody has to. */
const HELPERS = /* glsl */ `
const float PI = 3.14159265;
float random(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float random(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  float a = mix(mix(random(i + o.xxx), random(i + o.yxx), f.x), mix(random(i + o.xyx), random(i + o.yyx), f.x), f.y);
  float b = mix(mix(random(i + o.xxy), random(i + o.yxy), f.x), mix(random(i + o.xyy), random(i + o.yyy), f.x), f.y);
  return mix(a, b, f.z);
}
float noise(vec2 p) { return noise(vec3(p, 0.0)); }
float clouds(vec3 p) {
  float sum = 0.0;
  float size = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += noise(p) * size;
    p = p * 2.03 + 17.1;
    size *= 0.5;
  }
  return sum;
}
vec2 turned(vec2 p, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
vec3 fromSrgb(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 heldColor(float n) {
  return fromSrgb(vec3(floor(n / 65536.0), mod(floor(n / 256.0), 256.0), mod(n, 256.0)) / 255.0);
}
`;
const HELPED = [...HELPERS.matchAll(/^(?:const )?(?:float|vec2|vec3) (\w+)\b/gm)].map(
  (one) => one[1] as string,
);

const DECLARED: Readonly<Record<Setting['type'], string>> = {
  number: 'float',
  integer: 'int',
  toggle: 'bool',
  color: 'vec3',
  vector: 'vec3',
  picture: '',
};

const declared = (file: ShaderFile): string =>
  [
    'float time;',
    ...file.settings.map((one) =>
      one.type === 'picture' ? '' : `${DECLARED[one.type]} ${one.name};`,
    ),
  ]
    .filter((one) => one !== '')
    .join('\n');

/** Each setting out of the numbers it is held in. `number` says how the one at a place is read. */
const taken = (file: ShaderFile, number: (at: number) => string): string =>
  file.settings
    .map((one) => {
      const at = number(one.at);
      switch (one.type) {
        case 'number':
          return `  ${one.name} = ${at};`;
        case 'integer':
          return `  ${one.name} = int(floor(${at} + 0.5));`;
        case 'toggle':
          return `  ${one.name} = ${at} > 0.5;`;
        case 'color':
          return `  ${one.name} = heldColor(${at});`;
        case 'vector':
          return `  ${one.name} = vec3(${at}, ${number(one.at + 1)}, ${number(one.at + 2)});`;
        case 'picture':
          return '';
      }
    })
    .filter((one) => one !== '')
    .join('\n');

/** `texture(map, at)` as a call of ours by the picture's name, since a surface is handed a texel and no texture. */
const reading = (file: ShaderFile): string => {
  const pictures = file.settings.filter((one) => one.type === 'picture').map((one) => one.name);
  return pictures.length === 0
    ? file.body
    : file.body
        .replace(new RegExp(`\\btexture\\s*\\(\\s*(${pictures.join('|')})\\s*,`, 'g'), 'readOf_$1(')
        .replace(
          new RegExp(`\\btextureLod\\s*\\(\\s*(${pictures.join('|')})\\s*,`, 'g'),
          'readLodOf_$1(',
        );
};

/** Every name at the top of somebody's code: what it declares outside every brace. */
function topNames(body: string): string[] {
  const code = body.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ').replace(/^\s*#[^\n]*$/gm, ' ');
  let depth = 0;
  let outside = '';
  for (const one of code) {
    if (one === '{') depth += 1;
    if (depth === 0) outside += one;
    if (one === '}') {
      depth -= 1;
      if (depth === 0) outside += ';';
    }
  }
  const names = new Set<string>();
  for (const statement of outside.split(';')) {
    const struct = /\bstruct\s+(\w+)/.exec(statement);
    if (struct !== null) names.add(struct[1] as string);
    /* A function, or a constant and whatever else is said beside it. */
    const called =
      /^\s*(?:const\s+|highp\s+|mediump\s+|lowp\s+)*\w+(?:\s*\[[^\]]*\])?\s+(\w+)\s*(\(|=|\[|,|$)/.exec(
        statement,
      );
    if (called !== null) names.add(called[1] as string);
  }
  return [...names];
}

const SURFACE = /* glsl */ `struct Surface {
  vec3 color;
  float roughness;
  float metalness;
  vec3 normal;
  vec3 glow;
  float alpha;
  vec3 position;
  vec2 uv;
  vec3 eye;
};`;

/** The part of a whole program that is somebody's, and how many lines stand before it. */
export interface Written {
  readonly text: string;
  readonly before: number;
}
const join = (before: string, body: string, after: string): Written => ({
  text: `${before}\n${body}\n${after}`,
  before: before.split('\n').length,
});

/** What the engine's lit shader takes: see `surfaceCode` of `@driftengine/core`. */
export function surfaceText(file: ShaderFile): Written {
  const names = [
    ...new Set([
      'Surface',
      'time',
      'surface',
      ...HELPED,
      ...file.settings.map((one) => one.name),
      ...topNames(file.body),
      ...file.settings
        .filter((one) => one.type === 'picture')
        .flatMap((one) => [`readOf_${one.name}`, `readLodOf_${one.name}`]),
    ]),
  ];
  const lane = (at: number): string => (at < 4 ? `heldA.${'xyzw'[at]}` : `heldB.${'xy'[at - 4]}`);
  const pictures = file.settings.filter((one) => one.type === 'picture');
  return join(
    [
      ...names.map((name) => `#define ${name} own_${name}`),
      SURFACE,
      HELPERS.trim(),
      declared(file),
      /* A surface is read at the level its size on the screen asks for, whatever was said. */
      ...pictures.flatMap(({ name, at }) => {
        const read = at === 0 ? 'customPicture(at)' : `customPictureOf(${at}, at, 0.0)`;
        return [
          `vec4 readOf_${name}(vec2 at) { return ${read}; }`,
          `vec4 readLodOf_${name}(vec2 at, float level) { return ${read}; }`,
        ];
      }),
    ].join('\n'),
    reading(file),
    [
      'void surfaceCode(',
      '  inout vec3 heldAlbedo, inout float heldRough, inout float heldMetal, inout vec3 heldNormal,',
      '  inout float heldAlpha, inout vec3 heldGlow, vec3 heldPosition, vec2 heldUv, vec3 heldEye,',
      '  vec4 heldA, vec4 heldB',
      ') {',
      '  time = heldB.z;',
      taken(file, lane),
      '  Surface made = Surface(',
      '    heldAlbedo, heldRough, heldMetal, heldNormal, heldGlow, heldAlpha, heldPosition, heldUv, heldEye',
      '  );',
      '  surface(made);',
      '  heldAlbedo = max(made.color, vec3(0.0));',
      '  heldRough = made.roughness;',
      '  heldMetal = made.metalness;',
      '  heldNormal = made.normal;',
      '  heldAlpha = made.alpha;',
      '  heldGlow = max(made.glow, vec3(0.0));',
      '}',
      ...names.map((name) => `#undef ${name}`),
    ].join('\n'),
  );
}

/** A surface with a program round it, for a compiler that wants one to read. */
export function surfaceAlone(file: ShaderFile, target: 'webgl2' | 'webgpu'): Written {
  const { text, before } = surfaceText(file);
  const head =
    target === 'webgl2'
      ? '#version 300 es\nprecision highp float;\nprecision highp int;\nin vec3 vAt;\nout vec4 outColor;'
      : '#version 450\nlayout(location = 0) in vec3 vAt;\nlayout(location = 0) out vec4 outColor;';
  const stub =
    'vec4 customPicture(vec2 uv) { return vec4(uv, 0.0, 1.0); }\n' +
    'vec4 customPictureOf(int which, vec2 uv, float layer) { return vec4(uv, layer, float(which)); }\n' +
    'vec4 customPictureLod(int which, vec2 uv, float layer, float level) { return vec4(uv, layer + level, float(which)); }\n' +
    'vec4 customPictureGrad(int which, vec2 uv, float layer, vec2 ddx, vec2 ddy) { return vec4(uv + ddx + ddy, layer, float(which)); }';
  return {
    text: `${head}\n${stub}\n${text}\n${[
      'void main() {',
      '  vec3 a = vAt;',
      '  vec3 n = vAt;',
      '  vec3 g = vAt;',
      '  float r = vAt.x;',
      '  float m = vAt.y;',
      '  float o = vAt.z;',
      '  surfaceCode(a, r, m, n, o, g, vAt, vAt.xy, vAt, vec4(vAt, 1.0), vec4(vAt, 1.0));',
      '  outColor = vec4(a + n + g, r + m + o);',
      '}',
    ].join('\n')}\n`,
    before: before + head.split('\n').length + stub.split('\n').length,
  };
}

const PICTURES = 4;

/** A picture over the screen or a sky, whole: it is a pass of its own and no part of the engine's. */
export function wholeText(file: ShaderFile, target: 'webgl2' | 'webgpu'): Written {
  const vulkan = target === 'webgpu';
  const sky = file.kind === 'sky';
  const pictures = file.settings.filter((one) => one.type === 'picture');
  const read = (n: number, at: string, level: string): string =>
    vulkan
      ? `textureLod(sampler2D(tPicture${n}, sSmooth), vec2(${at}.x, 1.0 - ${at}.y), ${level})`
      : `textureLod(uPicture${n}, vec2(${at}.x, 1.0 - ${at}.y), ${level})`;
  const head = vulkan
    ? [
        '#version 450',
        `layout(set = 0, binding = 0) uniform Held { vec4 uHeld[${HELD}]; };`,
        'layout(set = 0, binding = 1) uniform sampler sSmooth;',
        'layout(set = 0, binding = 2) uniform texture2D tScene;',
        'layout(set = 0, binding = 3) uniform texture2D tDepth;',
        ...Array.from(
          { length: PICTURES },
          (_, n) => `layout(set = 0, binding = ${4 + n}) uniform texture2D tPicture${n};`,
        ),
        'layout(location = 0) in vec2 vAt;',
        'layout(location = 0) out vec4 outColor;',
      ]
    : [
        '#version 300 es',
        'precision highp float;',
        'precision highp int;',
        'precision highp sampler2D;',
        `uniform vec4 uHeld[${HELD}];`,
        'uniform sampler2D uScene;',
        'uniform sampler2D uDepth;',
        ...Array.from({ length: PICTURES }, (_, n) => `uniform sampler2D uPicture${n};`),
        'in vec2 vAt;',
        'out vec4 outColor;',
      ];
  /* Both count a picture's height from its foot here, whichever end the machine begins at. */
  const given = sky
    ? ['vec3 sun;']
    : [
        'vec2 resolution;',
        vulkan
          ? 'vec3 scene(vec2 uv) { return textureLod(sampler2D(tScene, sSmooth), vec2(uv.x, 1.0 - uv.y), 0.0).rgb; }'
          : 'vec3 scene(vec2 uv) { return textureLod(uScene, uv, 0.0).rgb; }',
        '/* Metres from the camera to what is seen there. */',
        'float depth(vec2 uv) {',
        `  vec2 at = clamp(uv, vec2(0.0), vec2(0.99999));`,
        vulkan
          ? `  ivec2 size = textureSize(sampler2D(tDepth, sSmooth), 0);\n  float held = texelFetch(sampler2D(tDepth, sSmooth), ivec2(vec2(at.x, 1.0 - at.y) * vec2(size)), 0).r;`
          : `  float held = texelFetch(uDepth, ivec2(at * vec2(textureSize(uDepth, 0))), 0).r;`,
        `  vec4 lens = uHeld[${FRAME_AT + 1}];`,
        '  float back = lens.z > 0.5 ? held : 1.0 - held;',
        '  return lens.x * lens.y / max(back * (lens.y - lens.x) + lens.x, 1e-6);',
        '}',
      ];
  const number = (at: number): string => `uHeld[${Math.floor(at / 4)}].${'xyzw'[at % 4]}`;
  return join(
    [
      ...head,
      HELPERS.trim(),
      declared(file),
      ...given,
      ...pictures.flatMap(({ name, at }) => [
        `vec4 readOf_${name}(vec2 at) { return ${read(at, 'at', '0.0')}; }`,
        `vec4 readLodOf_${name}(vec2 at, float level) { return ${read(at, 'at', 'level')}; }`,
      ]),
    ].join('\n'),
    reading(file),
    [
      'void main() {',
      `  vec4 frame = uHeld[${FRAME_AT}];`,
      '  time = frame.x;',
      ...(sky ? [`  sun = uHeld[${FRAME_AT + 1}].xyz;`] : ['  resolution = frame.zw;']),
      taken(file, number),
      ...(sky
        ? [
            `  vec2 at = vAt * 2.0 - 1.0;`,
            `  vec3 across = vec3(uHeld[${FRAME_AT + 1}].w, uHeld[${FRAME_AT + 2}].w, uHeld[${FRAME_AT + 3}].w);`,
            `  vec3 way = across + at.x * uHeld[${FRAME_AT + 2}].xyz + at.y * uHeld[${FRAME_AT + 3}].xyz;`,
            '  outColor = vec4(max(sky(normalize(way)), vec3(0.0)), 1.0);',
          ]
        : ['  outColor = vec4(mix(scene(vAt), max(picture(vAt), vec3(0.0)), frame.y), 1.0);']),
      '}',
    ].join('\n'),
  );
}
