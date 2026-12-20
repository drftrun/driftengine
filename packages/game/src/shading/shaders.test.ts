import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { compileShader, compileShaders, shaderKinds } from './compile.ts';
import { readShader, typeOf } from './read.ts';
import type { Translate } from './compile.ts';
import { SHADER_SAMPLES } from './guide.ts';
import { loadTranslator } from './load.ts';

const FIELD = `// Force field
// Energy that gathers at the edges.

uniform float speed; // 1, 0 to 5: how fast it moves
uniform vec3 tint;   // #35E0B0: its colour
uniform bool pulses; // yes: whether it comes and goes
uniform sampler2D map; // : what lies over it

const float EDGE = 3.0;
struct Wave { float high; float wide; };

float wave(vec3 at) {
  Wave one = Wave(1.0, 0.5);
  return noise(at * 4.0 + time * speed) * one.high * one.wide;
}

void surface(inout Surface s) {
  float edge = pow(1.0 - max(dot(s.normal, s.eye), 0.0), EDGE);
  if (pulses && wave(s.position) > 0.4) discard;
  s.color = texture(map, s.uv * 2.0).rgb * tint;
  s.glow = tint * edge;
}
`;

let naga: Translate;
beforeAll(async () => {
  naga = await loadTranslator(readFileSync(new URL('./naga/naga.wasm', import.meta.url)));
});

describe('a shader of a game', () => {
  it('SAYS ITS SETTINGS WHERE IT DECLARES THEM, and is a component with those fields', () => {
    const read = readShader('shaders/force-field.glsl', FIELD);
    if (!('kind' in read)) throw new Error(JSON.stringify(read));
    expect(read).toMatchObject({
      type: 'forceField',
      name: 'Force field',
      about: 'Energy that gathers at the edges.',
      kind: 'surface',
    });
    expect(read.settings).toEqual([
      { name: 'speed', type: 'number', value: 1, min: 0, max: 5, help: 'how fast it moves', at: 0 },
      { name: 'tint', type: 'color', value: '#35e0b0', help: 'its colour', at: 1 },
      { name: 'pulses', type: 'toggle', value: true, help: 'whether it comes and goes', at: 2 },
      { name: 'map', type: 'picture', value: null, help: 'what lies over it', at: 0 },
    ]);
    const [kind] = shaderKinds([read]);
    expect(kind?.label).toBe('Force field');
    expect(kind?.fields.map((one) => [one.name, one.kind, one.default])).toEqual([
      ['speed', 'number', 1],
      ['tint', 'color', '#35e0b0'],
      ['pulses', 'toggle', true],
      ['map', 'asset', null],
    ]);
  });

  it('BECOMES A FUNCTION THE ENGINE CALLS, IN BOTH LANGUAGES, with no name of its own loose in either', () => {
    const { shader, problems } = compileShader('shaders/force-field.glsl', FIELD, naga);
    expect(problems).toEqual([]);
    expect(shader?.glsl).toContain('#define wave own_wave');
    expect(shader?.glsl).toContain('#undef wave');
    expect(shader?.glsl).toContain('readOf_map( s.uv * 2.0)');
    const wgsl = shader?.wgsl ?? '';
    expect(wgsl).toMatch(
      /fn surfaceCode\(\w+: ptr<function, vec3<f32>>, \w+: ptr<function, f32>, \w+: ptr<function, f32>, \w+: ptr<function, vec3<f32>>, \w+: ptr<function, f32>, \w+: ptr<function, vec3<f32>>, \w+: vec3<f32>, \w+: vec2<f32>, \w+: vec3<f32>, \w+: vec4<f32>, \w+: vec4<f32>\)/,
    );
    /* All it needs, nothing it does not, and nothing of the program it was read in. */
    for (const name of ['own_wave', 'own_Wave', 'own_noise', 'own_tint'])
      expect(wgsl, name).toMatch(new RegExp(`\\b(fn|struct|var<private>) ${name}\\b`));
    expect(wgsl).not.toMatch(/fn (main|own_clouds|customPicture)\b|@fragment|outColor/);
    const names = [...wgsl.matchAll(/^(?:fn|struct|const|var<private>) (\w+)/gm)].map(
      (one) => one[1],
    );
    expect(names.filter((one) => !/^(own_|surfaceCode)/.test(one as string))).toEqual([]);
  });

  it('A SURFACE READS FOUR PICTURES, each by its own number in both languages, and a fifth is refused', () => {
    const reads = (n: number): string =>
      [
        '// Painted',
        ...Array.from({ length: n }, (_, i) => `uniform sampler2D p${i}; // : one of them`),
        'void surface(inout Surface s) {',
        ...Array.from({ length: n }, (_, i) => `  s.color += texture(p${i}, s.uv).rgb;`),
        '}',
      ].join('\n');
    const { shader, problems } = compileShader('shaders/painted.glsl', reads(4), naga);
    expect(problems).toEqual([]);
    expect(shader?.glsl).toContain('vec4 readOf_p0(vec2 at) { return customPicture(at); }');
    expect(shader?.glsl).toContain(
      'vec4 readOf_p3(vec2 at) { return customPictureOf(3, at, 0.0); }',
    );
    const wgsl = shader?.wgsl ?? '';
    for (const which of ['1i?', '2i?', '3i?'])
      expect(wgsl).toMatch(new RegExp(`customPictureOf\\(${which}, `));
    expect(wgsl, 'the engine has its own').not.toMatch(/fn customPictureOf\b/);
    const five = compileShader('shaders/painted.glsl', reads(5), naga);
    expect(five.problems.map((one) => one.message)).toEqual([
      'It reads 5 pictures, and a surface can read 4.',
    ]);
  });

  it('a picture over the screen and a sky are programs of their own', () => {
    const old = `// Old television
uniform float lines; // 400, 50 to 1000: how many
vec3 picture(vec2 uv) {
  vec3 seen = vec3(scene(uv + vec2(0.002, 0.0)).r, scene(uv).gb);
  float far = smoothstep(5.0, 40.0, depth(uv));
  return mix(seen, vec3(luma(seen)), far) * (0.8 + 0.2 * sin(uv.y * lines + time)) * step(0.0, resolution.x);
}`;
    const dusk = `vec3 sky(vec3 direction) {
  return mix(vec3(0.9, 0.4, 0.2), vec3(0.1, 0.15, 0.4), clouds(direction * 3.0)) + max(dot(direction, sun), 0.0);
}`;
    const made = compileShaders({ 'shaders/old.glsl': old, 'shaders/dusk.glsl': dusk }, naga);
    expect(made.problems).toEqual([]);
    expect(made.shaders.map((one) => [one.type, one.kind, one.name])).toEqual([
      ['dusk', 'sky', 'Dusk'],
      ['old', 'picture', 'Old television'],
    ]);
    for (const one of made.shaders) {
      expect(one.glsl.startsWith('#version 300 es')).toBe(true);
      expect(one.wgsl).toMatch(/@fragment\s+fn main\(/);
    }
    expect(shaderKinds(made.shaders)[1]?.fields.map((one) => one.name)).toEqual([
      'lines',
      'amount',
    ]);
  });

  it('SAYS WHAT IS WRONG ON THE LINE IT IS WRITTEN ON', () => {
    const at = (text: string): string[] =>
      compileShader('shaders/a.glsl', text, naga).problems.map(
        (one) => `${one.line}: ${one.message}`,
      );
    const wrong = FIELD.replace('s.glow = tint * edge;', 's.glow = tint * edges;');
    const [said] = at(wrong);
    expect(said).toMatch(/^21: .*edges/);
    expect(at('void main() {}')[0]).toContain('It needs one of three functions');
    expect(at('uniform mat4 m;\nvec3 sky(vec3 d) { return d; }')[0]).toMatch(/^1: .*not a mat4/);
    expect(at('uniform float time;\nvec3 sky(vec3 d) { return d; }')[0]).toContain(
      'time is there already',
    );
    const many = Array.from({ length: 7 }, (_, i) => `uniform float a${i};`).join('\n');
    expect(at(`${many}\nvoid surface(inout Surface s) { s.alpha = a0; }`)[0]).toContain(
      '7 numbers',
    );
    const two = compileShaders(
      {
        'shaders/a-b.glsl': 'vec3 sky(vec3 d) { return d; }',
        'shaders/a_b.glsl': 'vec3 sky(vec3 d) { return d; }',
      },
      null,
    );
    expect(two.problems[0]?.message).toContain('called the same');
    expect(typeOf('shaders/2-old_tv.glsl')).toBe('oldTv');
  });

  it('TEACHES WITH SHADERS THAT WORK: each one of the guide is made for both backends', () => {
    for (const [kind, text] of Object.entries(SHADER_SAMPLES)) {
      const { shader, problems } = compileShader(`shaders/${kind}.glsl`, text, naga);
      expect(problems).toEqual([]);
      expect(shader?.kind).toBe(kind);
      expect(shader?.wgsl).not.toBeNull();
    }
  });
});
