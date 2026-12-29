import { expect, test } from 'vitest';

import { FLAT_FRAG, FLAT_VERT } from '../generated/flat.wgsl.ts';
import { flatFrag, flatVert } from './index.ts';
import { withoutAbsent } from '../../backend/webgpu/absentAttributes.ts';
import {
  SHARED_COLOR,
  SHARED_GLOW,
  absentVaryings,
  unreadOfInstance,
  withoutVaryingsGlsl,
  withoutVaryingsWgsl,
} from './absentVaryings.ts';

const NOTHING = (): boolean => false;
const OPTIONS = {
  pointShadows: false,
  directionalShadows: true,
  environmentProbe: false,
  nightEmissive: false,
};
const VARIANT = 'directionalShadows';
const glsl = (instanced: boolean) => ({
  vertex: flatVert({ skinned: false, morphed: false, instanced }),
  fragment: flatFrag(OPTIONS),
});
const wgsl = (instanced: boolean) => ({
  vertex: FLAT_VERT.cut(instanced ? 'instanced' : 'none', new Set()),
  fragment: FLAT_FRAG.cut(VARIANT, new Set()),
});

/** What a stage hands over, or takes, by name. */
const glslOut = (text: string): string[] =>
  [...text.matchAll(/^(?:(?:flat|centroid) )?out \w+ (v\w+);/gm)]
    .map(([, name]) => name as string)
    .sort();
const glslIn = (text: string): string[] =>
  [...text.matchAll(/^(?:(?:flat|centroid) )?in (?:highp )?\w+ (v\w+);/gm)]
    .map(([, name]) => name as string)
    .sort();
const wgslOut = (text: string): string[] =>
  (/return VertexOutput\(([^;]*)\);/.exec(text)?.[1] ?? '')
    .split(', ')
    .filter((name) => name.startsWith('v'))
    .sort();
const wgslIn = (text: string): string[] =>
  [
    ...(/fn main\(([^\n]*)\) ->/.exec(text)?.[1] ?? '').matchAll(
      /@location\(\d+\) (?:@interpolate\([^)]*\) )?(v\w+):/g,
    ),
  ]
    .map(([, name]) => name as string)
    .sort();

const KEPT = ['vColor', 'vEmissive', 'vLightPos', 'vNormal', 'vWorldPos'];

/*
 * The two stages are cut apart and have to meet: a thing one hands over and the other does not take is a
 * program that will not link, on a phone, half a second into a game.
 */
test('A PLAIN MESH HANDS OVER FIVE THINGS OF SIXTEEN, and the two stages agree on them, on both backends', () => {
  const single = absentVaryings(NOTHING, false);
  expect(glslOut(glsl(false).vertex)).toHaveLength(16);
  const cut = withoutVaryingsGlsl(glsl(false), single);
  expect(glslOut(cut.vertex)).toEqual(KEPT);
  expect(glslIn(cut.fragment)).toEqual(KEPT);
  const made = withoutVaryingsWgsl(wgsl(false), single);
  expect(wgslOut(made.vertex)).toEqual(KEPT);
  expect(wgslIn(made.fragment)).toEqual(KEPT);
});

test('a batch still hands over its tint opacity, which no mesh has', () => {
  const batch = absentVaryings(NOTHING, true);
  expect(glslIn(withoutVaryingsGlsl(glsl(true), batch).fragment)).toEqual(
    [...KEPT, 'vAlpha'].sort(),
  );
  expect(wgslIn(withoutVaryingsWgsl(wgsl(true), batch).fragment)).toEqual(
    [...KEPT, 'vAlpha'].sort(),
  );
});

test('what a mesh has is handed over, and what it lacks reads as it did', () => {
  const mapped = absentVaryings((name) => name === 'uvs' || name === 'roughness', false);
  for (const taken of [
    glslIn(withoutVaryingsGlsl(glsl(false), mapped).fragment),
    wgslIn(withoutVaryingsWgsl(wgsl(false), mapped).fragment),
  ]) {
    expect(taken).toEqual([...KEPT, 'vRoughness', 'vUv'].sort());
  }
  const bare = absentVaryings(NOTHING, false);
  const { fragment } = withoutVaryingsGlsl(glsl(false), bare);
  expect(fragment).toContain('const float vRoughness = 0.4277;');
  expect(fragment, 'no glow colour is the albedo, not black').toContain(
    'const vec3 vEmissiveColor = vec3(-1.0, -1.0, -1.0);',
  );
  expect(fragment).toContain('const float vAlpha = 1.0;');
  expect(fragment).toContain('const int vHasTangents = 0;');
  const made = withoutVaryingsWgsl(wgsl(false), bare).fragment;
  expect(made).toContain('vRoughness_1 = 0.4277;');
  expect(made).toContain('vEmissiveColor_1 = vec3<f32>(-1.0, -1.0, -1.0);');
  expect(made).toContain('vHasTangents_1 = 0i;');
});

/*
 * Five attributes an instance, and a phone reads each for every vertex of every one: a cube with no tint
 * and no picture is placed by three rows.
 */
test('AN UNTINTED INSTANCE OF A PLAIN MESH READS ITS PLACEMENT AND NOTHING ELSE, on both backends', () => {
  const asked = (text: string): string[] =>
    [...text.matchAll(/\bin vec4 (aInstance\w+);/g)].map(([, name]) => name as string);
  const askedOf = (text: string): string[] =>
    [
      ...(/fn main\(([^\n]*)\) ->/.exec(text)?.[1] ?? '').matchAll(
        /@location\(\d+\) (aInstance\w*?)_?: /g,
      ),
    ]
      .map(([, name]) => name as string)
      .sort();
  const rows = ['aInstanceRow0', 'aInstanceRow1', 'aInstanceRow2'];
  const read = (has: (name: string) => boolean, tinted: boolean): [string[], string[]] => {
    const lacks = absentVaryings(has, tinted);
    const { vertex } = withoutVaryingsWgsl(wgsl(true), lacks);
    return [
      asked(withoutVaryingsGlsl(glsl(true), lacks).vertex).sort(),
      askedOf(withoutAbsent(vertex, unreadOfInstance(lacks)).code),
    ];
  };
  expect(read(NOTHING, false)).toEqual([rows, rows]);
  const tinted = [...rows, 'aInstanceTint'];
  expect(read(NOTHING, true)).toEqual([tinted, tinted]);
  const pictured = ['aInstanceCell', ...rows];
  expect(
    read((name) => name === 'uvs', false),
    'a flipbook has its cell',
  ).toEqual([pictured, pictured]);
});

test('A COLOUR AND A GLOW A MESH SHARES ARE THE FRAGMENT STAGE’S OWN UNIFORMS on WebGL2, under the tint of the draw', () => {
  const lacks = absentVaryings(NOTHING, false) | SHARED_COLOR | SHARED_GLOW;
  const { vertex, fragment } = withoutVaryingsGlsl(glsl(true), lacks);
  expect(glslOut(vertex)).toEqual(['vLightPos', 'vNormal', 'vWorldPos']);
  expect(glslIn(fragment)).toEqual(['vLightPos', 'vNormal', 'vWorldPos']);
  expect(fragment).toContain('uniform vec3 uSharedColor;\n#define vColor uSharedColor\n');
  /* A draw's tint is a uniform as well, so one with a tint is drawn by the same program: see `Mesh.lacks`. */
  expect(withoutVaryingsGlsl(glsl(false), lacks).fragment).toContain(
    'uniform vec3 uSharedColor;\nuniform vec3 uTint;\n#define vColor (uSharedColor * uTint)\n',
  );
  expect(fragment).toContain('uniform float vEmissive;');
});
